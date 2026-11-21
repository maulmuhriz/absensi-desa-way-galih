<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Pengajuan;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class AdminPengajuanController extends Controller
{
    /**
     * Dapatkan daftar semua pengajuan pegawai dengan filter status, kategori, tanggal & search.
     * Endpoint: GET /api/admin/pengajuan
     */
    public function index(Request $request): JsonResponse
    {
        $query = Pengajuan::with(['user:id,name,email,avatar,jabatan', 'diprosesOleh:id,name'])
            ->orderBy('created_at', 'desc');

        if ($request->filled('status') && $request->query('status') !== 'semua') {
            $query->where('status', $request->query('status'));
        }

        if ($request->filled('jenis') && $request->query('jenis') !== 'semua') {
            $jenisVal = $request->query('jenis');
            if ($jenisVal === 'izin' || $jenisVal === 'IZIN_PRIBADI') {
                $query->whereIn('jenis', ['izin', 'IZIN_PRIBADI']);
            } elseif ($jenisVal === 'sakit' || $jenisVal === 'SAKIT') {
                $query->whereIn('jenis', ['sakit', 'SAKIT']);
            } elseif ($jenisVal === 'cuti' || $jenisVal === 'CUTI_TAHUNAN') {
                $query->whereIn('jenis', ['cuti', 'CUTI_TAHUNAN']);
            } elseif (in_array($jenisVal, ['tugas_luar', 'dinas_luar', 'DINAS_LUAR', 'sppd'])) {
                $query->whereIn('jenis', ['tugas_luar', 'dinas_luar', 'DINAS_LUAR', 'sppd']);
            } else {
                $query->where('jenis', $jenisVal);
            }
        }

        if ($request->filled('search')) {
            $search = $request->query('search');
            $query->where(function ($q) use ($search) {
                $q->where('keterangan', 'like', "%{$search}%")
                  ->orWhereHas('user', function ($uq) use ($search) {
                      $uq->where('name', 'like', "%{$search}%")
                         ->orWhere('email', 'like', "%{$search}%")
                         ->orWhere('jabatan', 'like', "%{$search}%");
                  });
            });
        }

        if ($request->filled('wilayah') && $request->query('wilayah') !== 'semua') {
            $wilayah = $request->query('wilayah');
            $query->whereHas('user', function ($uq) use ($wilayah) {
                $uq->where('jabatan', 'like', "%{$wilayah}%");
            });
        }

        if ($request->filled('bulan')) {
            try {
                $date = Carbon::parse($request->query('bulan'));
                $query->whereMonth('tanggal_mulai', $date->month)
                      ->whereYear('tanggal_mulai', $date->year);
            } catch (\Exception $e) {
                // Ignore parse error
            }
        }

        // Summary counts
        $totalCount = Pengajuan::count();
        $menungguCount = Pengajuan::where('status', 'menunggu')->count();
        $disetujuiCount = Pengajuan::where('status', 'disetujui')->count();
        $ditolakCount = Pengajuan::where('status', 'ditolak')->count();

        $perPage = (int) $request->query('per_page', 10);
        $paginator = $query->paginate($perPage);

        // Inject url_lampiran lengkap & format rentang tanggal
        $items = collect($paginator->items())->map(function ($p) {
            $lampiranUrl = null;
            $downloadUrl = null;
            if ($p->lampiran_path) {
                if (str_starts_with($p->lampiran_path, 'http')) {
                    $lampiranUrl = \App\Services\CloudinaryService::getPreviewUrl($p->lampiran_path);
                    $downloadUrl = \App\Services\CloudinaryService::getSignedDownloadUrl($p->lampiran_path, true);
                } else {
                    $lampiranUrl = Storage::disk('public')->url($p->lampiran_path);
                    $downloadUrl = $lampiranUrl;
                }
            }
            $p->url_lampiran = $lampiranUrl;
            $p->download_url = $downloadUrl;
            // Nama berkas deskriptif (mis. "izin_budi-santoso_2026-11-24.jpg").
            // Fallback ke nama dari URL untuk data lama yang belum punya kolom ini.
            $p->lampiran_nama = $p->lampiran_nama
                ?: ($p->lampiran_path ? basename(parse_url($p->lampiran_path, PHP_URL_PATH) ?: $p->lampiran_path) : null);

            try {
                $start = Carbon::parse($p->tanggal_mulai);
                $end = Carbon::parse($p->tanggal_selesai);
                $startStr = $start->locale('id')->isoFormat('D MMM Y');
                $endStr = $end->locale('id')->isoFormat('D MMM Y');
                $p->rentang_label = $startStr === $endStr ? $startStr : "{$startStr} s/d {$endStr}";
                $days = $start->diffInDays($end) + 1;
                $p->durasi_hari = $days;
                $p->durasi_label = "{$days} Hari";
            } catch (\Exception $e) {
                $p->rentang_label = "{$p->tanggal_mulai} s/d {$p->tanggal_selesai}";
                $p->durasi_label = '1 Hari';
            }

            return $p;
        });

        return response()->json([
            'success' => true,
            'summary' => [
                'total' => $totalCount,
                'menunggu' => $menungguCount,
                'disetujui' => $disetujuiCount,
                'ditolak' => $ditolakCount,
            ],
            'data' => [
                'current_page' => $paginator->currentPage(),
                'data' => $items,
                'first_page_url' => $paginator->url(1),
                'from' => $paginator->firstItem(),
                'last_page' => $paginator->lastPage(),
                'last_page_url' => $paginator->url($paginator->lastPage()),
                'next_page_url' => $paginator->nextPageUrl(),
                'path' => $paginator->path(),
                'per_page' => $paginator->perPage(),
                'prev_page_url' => $paginator->previousPageUrl(),
                'to' => $paginator->lastItem(),
                'total' => $paginator->total(),
            ],
        ]);
    }

    /**
     * Aksi Persetujuan / Penolakan Pengajuan tunggal oleh Admin.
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
            'aksi' => $request->input('status') === 'disetujui' ? 'PERSETUJUAN_CUTI' : 'PENOLAKAN_CUTI',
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

    /**
     * Setujui semua pengajuan yang sedang menunggu persetujuan (Bulk Approve).
     * Endpoint: POST /api/admin/pengajuan/bulk-approve
     */
    public function bulkApprove(Request $request): JsonResponse
    {
        $query = Pengajuan::where('status', 'menunggu');

        if ($request->filled('ids') && is_array($request->input('ids'))) {
            $query->whereIn('id', $request->input('ids'));
        }

        $items = $query->get();
        $count = $items->count();

        if ($count === 0) {
            return response()->json([
                'success' => true,
                'message' => 'Tidak ada pengajuan berstatus menunggu untuk disetujui.',
                'approved_count' => 0,
            ]);
        }

        foreach ($items as $item) {
            $oldData = $item->toArray();
            $item->update([
                'status' => 'disetujui',
                'diproses_oleh' => $request->user()->id,
                'waktu_keputusan' => now(),
                'catatan_keputusan' => 'Disetujui otomatis secara serentak oleh Admin Presensi.',
            ]);

            AuditLog::create([
                'user_id' => $request->user()->id,
                'aksi' => 'PERSETUJUAN_CUTI_MASSAL',
                'entitas' => 'pengajuan',
                'entitas_id' => $item->id,
                'nilai_lama' => $oldData,
                'nilai_baru' => $item->toArray(),
                'ip_address' => $request->ip(),
                'user_agent' => $request->userAgent(),
            ]);
        }

        return response()->json([
            'success' => true,
            'message' => "{$count} pengajuan berhasil diverifikasi dan disetujui sekaligus.",
            'approved_count' => $count,
        ]);
    }
}
