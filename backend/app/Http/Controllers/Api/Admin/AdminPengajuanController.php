<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Pengajuan;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminPengajuanController extends Controller
{
    /**
     * Dapatkan daftar semua pengajuan pegawai dengan filter status & search.
     * Endpoint: GET /api/admin/pengajuan
     */
    public function index(Request $request): JsonResponse
    {
        $status = $request->query('status'); // menunggu, disetujui, ditolak
        $jenis = $request->query('jenis');

        $query = Pengajuan::with(['user:id,name,email,jabatan,avatar', 'diprosesOleh:id,name'])
            ->orderBy('created_at', 'desc');

        if ($status) {
            $query->where('status', $status);
        }

        if ($jenis) {
            $query->where('jenis', $jenis);
        }

        $pengajuan = $query->paginate($request->query('per_page', 15));

        return response()->json([
            'success' => true,
            'data' => $pengajuan,
        ]);
    }

    /**
     * Aksi Persetujuan / Penolakan Pengajuan oleh Admin.
     * Endpoint: PATCH /api/admin/pengajuan/{id}/status
     */
    public function updateStatus(Request $request, int $id): JsonResponse
    {
        $request->validate([
            'status' => 'required|in:disetujui,ditolak',
            'catatan_keputusan' => 'nullable|string|max:500',
        ]);

        $pengajuan = Pengajuan::findOrFail($id);
        $oldData = $pengajuan->toArray();

        $pengajuan->update([
            'status' => $request->input('status'),
            'diproses_oleh' => $request->user()->id,
            'waktu_keputusan' => now(),
            'catatan_keputusan' => $request->input('catatan_keputusan'),
        ]);

        // Audit Log
        AuditLog::create([
            'user_id' => $request->user()->id,
            'aksi' => strtoupper($request->input('status')) . '_PENGAJUAN',
            'entitas' => 'pengajuan',
            'entitas_id' => $pengajuan->id,
            'nilai_lama' => $oldData,
            'nilai_baru' => $pengajuan->toArray(),
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Status pengajuan berhasil diperbarui.',
            'data' => $pengajuan->load(['user:id,name,jabatan', 'diprosesOleh:id,name']),
        ]);
    }
}
