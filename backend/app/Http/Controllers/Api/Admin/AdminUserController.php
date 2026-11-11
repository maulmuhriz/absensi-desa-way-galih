<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Role;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AdminUserController extends Controller
{
    /**
     * Menampilkan daftar pegawai dan whitelist SSO.
     * Endpoint: GET /api/admin/users
     */
    public function index(Request $request): JsonResponse
    {
        $query = User::with('roles')->orderBy('id', 'asc');

        if ($request->filled('search')) {
            $search = $request->query('search');
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%")
                  ->orWhere('unit_kerja', 'like', "%{$search}%");
            });
        }

        if ($request->filled('status')) {
            $query->where('status_akun', $request->query('status'));
        }

        if ($request->filled('role')) {
            $roleName = $request->query('role');
            $query->whereHas('roles', function ($q) use ($roleName) {
                $q->where('nama', $roleName);
            });
        }

        // Summary counts
        $total = User::count();
        $adminCount = User::whereHas('roles', fn($q) => $q->where('nama', 'Admin'))->count();
        $pegawaiCount = User::whereHas('roles', fn($q) => $q->where('nama', 'Pegawai'))->count();
        $aktifCount = User::where('status_akun', 'Aktif')->count();
        $nonaktifCount = User::where('status_akun', 'Nonaktif')->count();

        $perPage = (int) $request->query('per_page', 10);
        $users = $query->paginate($perPage);

        return response()->json([
            'success' => true,
            'summary' => [
                'total' => $total,
                'admin_count' => $adminCount,
                'pegawai_count' => $pegawaiCount,
                'aktif_count' => $aktifCount,
                'nonaktif_count' => $nonaktifCount,
            ],
            'data' => $users,
        ]);
    }

    /**
     * Mendaftarkan aparatur / whitelist email Google baru.
     * Endpoint: POST /api/admin/users
     */
    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|unique:users,email',
            'unit_kerja' => 'nullable|string|max:255',
            'no_hp' => 'nullable|string|max:30',
            'role' => 'required|in:Admin,Pegawai',
            'status_akun' => 'nullable|in:Aktif,Nonaktif',
        ]);

        $user = User::create([
            'name' => $request->input('name'),
            'email' => $request->input('email'),
            'unit_kerja' => $request->input('unit_kerja', 'Kantor Desa Way Galih'),
            'no_hp' => $request->input('no_hp'),
            'status_akun' => $request->input('status_akun', 'Aktif'),
            'password' => Hash::make('password123'),
            'email_verified_at' => now(),
        ]);

        $role = Role::firstOrCreate(['nama' => $request->input('role')]);
        $user->roles()->sync([$role->id]);

        // Audit Log
        AuditLog::create([
            'user_id' => $request->user()->id,
            'aksi' => 'TAMBAH_WHITELIST',
            'entitas' => 'users',
            'entitas_id' => $user->id,
            'nilai_baru' => [
                'name' => $user->name,
                'email' => $user->email,
                'role' => $request->input('role'),
                'unit_kerja' => $user->unit_kerja,
            ],
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Pegawai berhasil didaftarkan ke sistem whitelist Google SSO.',
            'data' => $user->load('roles'),
        ], 201);
    }

    /**
     * Mengubah status aktif/nonaktif akun aparatur.
     * Endpoint: PATCH /api/admin/users/{id}/status
     */
    public function updateStatus(Request $request, int $id): JsonResponse
    {
        $request->validate([
            'status_akun' => 'required|in:Aktif,Nonaktif',
        ]);

        $user = User::findOrFail($id);
        $oldStatus = $user->status_akun;

        $user->update([
            'status_akun' => $request->input('status_akun'),
        ]);

        AuditLog::create([
            'user_id' => $request->user()->id,
            'aksi' => 'UBAH_STATUS_AKUN',
            'entitas' => 'users',
            'entitas_id' => $user->id,
            'nilai_lama' => ['status_akun' => $oldStatus],
            'nilai_baru' => ['status_akun' => $user->status_akun],
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'success' => true,
            'message' => "Status akun {$user->name} berhasil diubah menjadi {$user->status_akun}.",
            'data' => $user->load('roles'),
        ]);
    }
}
