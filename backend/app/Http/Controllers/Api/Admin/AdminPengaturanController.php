<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\PengaturanDesa;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminPengaturanController extends Controller
{
    /**
     * Daftar kunci yang boleh diubah lewat API.
     * Dibatasi agar tidak ada kunci sembarangan yang bisa disisipkan.
     */
    private const KUNCI_DIIZINKAN = [
        'desa_nama',
        'desa_kecamatan',
        'desa_kabupaten',
        'kades_nama',
        'kades_nipd',
        'kades_jabatan',
        'sekdes_nama',
        'sekdes_nipd',
        'sekdes_jabatan',
    ];

    /**
     * Ambil pengaturan pejabat desa.
     * Endpoint: GET /api/admin/pengaturan-desa
     */
    public function index(): JsonResponse
    {
        return response()->json([
            'success' => true,
            'data' => PengaturanDesa::pejabat(),
        ]);
    }

    /**
     * Perbarui pengaturan pejabat desa (Kades/Sekdes) agar tidak perlu
     * mengubah kode saat terjadi pergantian pejabat.
     * Endpoint: PATCH /api/admin/pengaturan-desa
     */
    public function update(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'desa_nama' => 'nullable|string|max:150',
            'desa_kecamatan' => 'nullable|string|max:150',
            'desa_kabupaten' => 'nullable|string|max:150',
            'kades_nama' => 'nullable|string|max:150',
            'kades_nipd' => 'nullable|string|max:60',
            'kades_jabatan' => 'nullable|string|max:150',
            'sekdes_nama' => 'nullable|string|max:150',
            'sekdes_nipd' => 'nullable|string|max:60',
            'sekdes_jabatan' => 'nullable|string|max:150',
        ], [
            'kades_nama.max' => 'Nama Kepala Desa maksimal 150 karakter.',
            'kades_nipd.max' => 'NIPD Kepala Desa maksimal 60 karakter.',
            'sekdes_nama.max' => 'Nama Sekretaris Desa maksimal 150 karakter.',
            'sekdes_nipd.max' => 'NIPD Sekretaris Desa maksimal 60 karakter.',
        ]);

        $lama = PengaturanDesa::pejabat();

        // Hanya simpan kunci yang diizinkan.
        $data = array_intersect_key($validated, array_flip(self::KUNCI_DIIZINKAN));

        PengaturanDesa::simpanBanyak($data);

        AuditLog::create([
            'user_id' => $request->user()->id,
            'aksi' => 'UBAH_PENGATURAN_DESA',
            'entitas' => 'pengaturan_desa',
            'entitas_id' => null,
            'nilai_lama' => $lama,
            'nilai_baru' => PengaturanDesa::pejabat(),
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Pengaturan pejabat desa berhasil diperbarui.',
            'data' => PengaturanDesa::pejabat(),
        ]);
    }
}
