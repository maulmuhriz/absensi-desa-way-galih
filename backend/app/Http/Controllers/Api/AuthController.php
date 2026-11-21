<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class AuthController extends Controller
{
    /**
     * Login via Google OAuth (ID Token / Credential).
     * Endpoint: POST /api/auth/google
     */
    public function googleLogin(Request $request): JsonResponse
    {
        $request->validate([
            'credential' => 'required|string',
        ]);

        $credential = $request->input('credential');

        // 1. Verifikasi Google JWT Token menggunakan Google Tokeninfo endpoint
        try {
            $response = Http::timeout(15)->get('https://oauth2.googleapis.com/tokeninfo', [
                'id_token' => $credential,
            ]);

            if ($response->failed()) {
                // Catat alasan sebenarnya agar operator bisa mendiagnosis
                // (mis. CLIENT ID salah, token kedaluwarsa, jam server meleset).
                Log::warning('Google tokeninfo gagal', [
                    'status' => $response->status(),
                    'body' => substr((string) $response->body(), 0, 500),
                    'ip' => $request->ip(),
                ]);

                return response()->json([
                    'message' => 'Token autentikasi Google tidak valid atau sudah kedaluwarsa. Silakan masuk ulang.',
                ], 401);
            }

            $payload = $response->json();
            $email = $payload['email'] ?? null;
            $googleId = $payload['sub'] ?? null;
            $avatar = $payload['picture'] ?? null;

            if (!$email) {
                Log::warning('Google tokeninfo tidak memuat email', [
                    'keys' => array_keys((array) $payload),
                    'ip' => $request->ip(),
                ]);

                return response()->json([
                    'message' => 'Email tidak ditemukan dari data akun Google. Pastikan izin email diberikan saat login.',
                ], 422);
            }

            // Verifikasi audience (aud) bila CLIENT ID dikonfigurasi.
            // Tanpa ini, token dari aplikasi Google lain bisa diterima.
            $clientId = config('services.google.client_id');
            $aud = $payload['aud'] ?? null;

            if (!empty($clientId) && $aud !== $clientId) {
                Log::warning('Google token audience tidak cocok', [
                    'aud' => $aud,
                    'ip' => $request->ip(),
                ]);

                return response()->json([
                    'message' => 'Token Google bukan untuk aplikasi ini. Silakan masuk ulang dari aplikasi presensi desa.',
                ], 401);
            }
        } catch (\Throwable $e) {
            Log::error('Gagal menghubungi server verifikasi Google', [
                'error' => $e->getMessage(),
                'ip' => $request->ip(),
            ]);

            return response()->json([
                'message' => 'Server tidak dapat menghubungi layanan verifikasi Google. Silakan coba lagi beberapa saat lagi.',
            ], 503);
        }

        // 2. Cek Whitelist Pegawai di Database (Status 403 jika belum terdaftar)
        $user = User::with('roles')->where('email', $email)->first();

        if (!$user) {
            return response()->json([
                'message' => "Email {$email} belum terdaftar dalam whitelist resmi Pemerintah Desa Way Galih. Silakan hubungi Sekretaris Desa.",
            ], 403);
        }

        // 3. Cek Status Akun Aktif / Nonaktif (Status 423 jika dinonaktifkan)
        if ($user->status_akun !== 'Aktif') {
            return response()->json([
                'message' => 'Akun pegawai Anda sedang dinonaktifkan oleh Administrator Desa.',
            ], 423);
        }

        // 4. Update data Google ID, avatar, dan last_login_at
        $user->update([
            'google_id' => $googleId,
            'avatar' => $user->avatar ?: $avatar,
            'last_login_at' => now(),
        ]);

        // 5. Generate Token Sanctum
        $token = $user->createToken('auth_token')->plainTextToken;

        // 6. Catat Audit Log
        AuditLog::create([
            'user_id' => $user->id,
            'aksi' => 'LOGIN_GOOGLE',
            'entitas' => 'users',
            'entitas_id' => $user->id,
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'token' => $token,
            'user' => $this->formatUserData($user),
        ]);
    }

    /**
     * Dapatkan data user saat ini yang sedang terotentikasi.
     * Endpoint: GET /api/user atau GET /api/auth/me
     */
    public function me(Request $request): JsonResponse
    {
        $user = $request->user()->load('roles');

        return response()->json([
            'data' => $this->formatUserData($user),
        ]);
    }

    /**
     * Logout & hapus token Sanctum aktif.
     * Endpoint: POST /api/auth/logout
     */
    public function logout(Request $request): JsonResponse
    {
        $user = $request->user();

        AuditLog::create([
            'user_id' => $user->id,
            'aksi' => 'LOGOUT',
            'entitas' => 'users',
            'entitas_id' => $user->id,
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'message' => 'Berhasil logout.',
        ]);
    }

    /**
     * Format struktur user agar seragam dengan frontend.
     */
    private function formatUserData(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'jabatan' => $user->jabatan,
            'noHp' => $user->no_hp,
            'roles' => $user->roles->pluck('nama')->toArray(),
            'status' => $user->status_akun,
            'avatar' => $user->avatar,
        ];
    }
}
