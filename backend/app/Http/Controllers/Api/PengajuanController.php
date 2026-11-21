<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Pengajuan;
use App\Services\CloudinaryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class PengajuanController extends Controller
{
    /**
     * Ambil riwayat pengajuan milik user yang sedang login.
     * Endpoint: GET /api/pengajuan/my
     */
    public function myLeaves(Request $request): JsonResponse
    {
        $leaves = Pengajuan::with('diprosesOleh:id,name')
            ->where('user_id', $request->user()->id)
            ->orderBy('created_at', 'desc')
            ->get()
            ->map(function ($item) {
                $lampiranUrl = null;
                $downloadUrl = null;
                $lampiranPersisten = true;
                if ($item->lampiran_path) {
                    if (str_starts_with($item->lampiran_path, 'http')) {
                        $lampiranUrl = \App\Services\CloudinaryService::getPreviewUrl($item->lampiran_path);
                        $downloadUrl = \App\Services\CloudinaryService::getSignedDownloadUrl($item->lampiran_path, true);
                    } else {
                        $lampiranUrl = Storage::disk('public')->url($item->lampiran_path);
                        $downloadUrl = $lampiranUrl;
                        // Lampiran tersimpan di disk lokal server, yang bersifat
                        // sementara (ephemeral) di Railway: bisa hilang saat restart.
                        $lampiranPersisten = false;
                    }
                }
                $item->url_lampiran = $lampiranUrl;
                $item->download_url = $downloadUrl;
                // false = berkas hanya ada di disk lokal server (bisa hilang saat restart)
                $item->lampiran_persisten = $lampiranPersisten;
                // Nama berkas deskriptif untuk ditampilkan di UI.
                $item->lampiran_nama = $item->lampiran_nama
                    ?: ($item->lampiran_path ? basename(parse_url($item->lampiran_path, PHP_URL_PATH) ?: $item->lampiran_path) : null);

                try {
                    $start = \Carbon\Carbon::parse($item->tanggal_mulai);
                    $end = \Carbon\Carbon::parse($item->tanggal_selesai);
                    $startStr = $start->locale('id')->isoFormat('D MMM Y');
                    $endStr = $end->locale('id')->isoFormat('D MMM Y');
                    $item->rentang_label = $startStr === $endStr ? $startStr : "{$startStr} s/d {$endStr}";
                    $days = $start->diffInDays($end) + 1;
                    $item->durasi_hari = $days;
                    $item->durasi_label = "{$days} Hari";
                } catch (\Exception $e) {
                    $item->rentang_label = "{$item->tanggal_mulai} s/d {$item->tanggal_selesai}";
                    $item->durasi_label = '1 Hari';
                }

                return $item;
            });

        return response()->json([
            'success' => true,
            'data' => $leaves,
        ]);
    }

    /**
     * Submit pengajuan baru (Izin, Sakit, Cuti, Dinas Luar).
     * Endpoint: POST /api/pengajuan
     */
    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'jenis' => 'required|string|in:izin,sakit,cuti,dinas_luar,IZIN_PRIBADI,SAKIT,CUTI_TAHUNAN,DINAS_LUAR',
            'tanggal_mulai' => 'required|date',
            'tanggal_selesai' => 'required|date|after_or_equal:tanggal_mulai',
            'keterangan' => 'required|string|max:1000',
            'lampiran' => 'nullable|file|mimes:pdf,jpg,jpeg,png|max:5120', // max 5MB
        ]);

        // Mapping jenis dari format frontend jika berupa uppercase
        $jenisMap = [
            'IZIN_PRIBADI' => 'izin',
            'SAKIT' => 'sakit',
            'CUTI_TAHUNAN' => 'cuti',
            'DINAS_LUAR' => 'dinas_luar',
            'izin' => 'izin',
            'sakit' => 'sakit',
            'cuti' => 'cuti',
            'dinas_luar' => 'dinas_luar',
        ];
        $jenis = $jenisMap[$request->input('jenis')] ?? 'izin';

        // Jika sakit, wajib upload lampiran
        if ($jenis === 'sakit' && !$request->hasFile('lampiran')) {
            return response()->json([
                'message' => 'Pengajuan sakit wajib melampirkan surat dokter atau surat keterangan.',
            ], 422);
        }

        $lampiranPath = null;
        $lampiranNama = null;
        if ($request->hasFile('lampiran')) {
            $file = $request->file('lampiran');

            // Nama berkas deskriptif: <jenis>_<nama-pegawai>_<tanggal>.<ext>
            // Sebelumnya Cloudinary membuat public_id acak sehingga UI hanya
            // menampilkan "nvntxuptdzhe6uysm..." yang tidak informatif.
            $lampiranNama = CloudinaryService::namaBerkasLampiran(
                $jenis,
                $request->user()?->name,
                $request->input('tanggal_mulai'),
                $file
            );

            $uploadRes = CloudinaryService::upload($file, 'lampiran_pengajuan', $lampiranNama);

            // BUG YANG DIPERBAIKI: dulu hasil upload yang GAGAL total tetap
            // disimpan sebagai pengajuan dengan lampiran kosong, sehingga
            // pengguna mengira lampirannya masuk padahal tidak ada berkas.
            if (empty($uploadRes['ok']) || empty($uploadRes['path'])) {
                return response()->json([
                    'success' => false,
                    'message' => 'Lampiran gagal disimpan. Silakan coba lagi atau hubungi Admin Presensi.',
                ], 422);
            }

            $lampiranPath = $uploadRes['path'];
        }

        $pengajuan = Pengajuan::create([
            'user_id' => $request->user()->id,
            'jenis' => $jenis,
            'tanggal_mulai' => $request->input('tanggal_mulai'),
            'tanggal_selesai' => $request->input('tanggal_selesai'),
            'keterangan' => $request->input('keterangan'),
            'lampiran_path' => $lampiranPath,
            'lampiran_nama' => $lampiranNama,
            'status' => 'menunggu',
        ]);

        // Catat Audit Log
        AuditLog::create([
            'user_id' => $request->user()->id,
            'aksi' => 'SUBMIT_PENGAJUAN',
            'entitas' => 'pengajuan',
            'entitas_id' => $pengajuan->id,
            'nilai_baru' => $pengajuan->toArray(),
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Pengajuan berhasil dikirim dan menunggu persetujuan.',
            'data' => $pengajuan,
        ], 201);
    }
}
