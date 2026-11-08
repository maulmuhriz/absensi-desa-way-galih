<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DevAuthController extends Controller
{
    /**
     * Endpoint khusus testing lokal: Login cepat tanpa perlu Google Cloud Console Client ID.
     * Endpoint: POST /api/auth/dev-login
     */
    public function devLogin(Request $request): JsonResponse
    {
        $request->validate([
            'email' => 'required|email',
        ]);

        $email = $request->input('email');
        $user = User::with('roles')->where('email', $email)->first();

        if (!$user) {
            return response()->json([
                'message' => "Email {$email} belum terdaftar dalam whitelist resmi Pemerintah Desa Way Galih.",
            ], 403);
        }

        if ($user->status_akun !== 'Aktif') {
            return response()->json([
                'message' => 'Akun pegawai Anda sedang dinonaktifkan oleh Administrator Desa.',
            ], 423);
        }

        $user->update([
            'last_login_at' => now(),
        ]);

        $token = $user->createToken('auth_token')->plainTextToken;

        AuditLog::create([
            'user_id' => $user->id,
            'aksi' => 'DEV_LOGIN_TEST',
            'entitas' => 'users',
            'entitas_id' => $user->id,
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'token' => $token,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'jabatan' => $user->jabatan,
                'unitKerja' => $user->unit_kerja,
                'noHp' => $user->no_hp,
                'roles' => $user->roles->pluck('nama')->toArray(),
                'status' => $user->status_akun,
                'avatar' => $user->avatar,
            ],
        ]);
    }
}
