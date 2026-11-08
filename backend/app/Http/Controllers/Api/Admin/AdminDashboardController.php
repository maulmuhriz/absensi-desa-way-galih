<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Absensi;
use App\Models\AuditLog;
use App\Models\Pengajuan;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminDashboardController extends Controller
{
    /**
     * Ringkasan statistik kehadiran hari ini untuk Dashboard Admin.
     * Endpoint: GET /api/admin/dashboard-stats
     */
    public function stats(): JsonResponse
    {
        $today = Carbon::today()->toDateString();

        $totalPegawai = User::where('status_akun', 'Aktif')->count();

        // Absensi hari ini
        $hadirTepatWaktu = Absensi::where('tanggal', $today)
            ->where('status', 'hadir')
            ->where('metode', 'qr')
            ->count();

        $terlambat = Absensi::where('tanggal', $today)
            ->where('status', 'terlambat')
            ->count();

        $tugasLuar = Absensi::where('tanggal', $today)
            ->where('metode', 'tugas_luar')
            ->count();

        // Pengajuan aktif hari ini yang sudah disetujui
        $izinCuti = Pengajuan::where('status', 'disetujui')
            ->whereDate('tanggal_mulai', '<=', $today)
            ->whereDate('tanggal_selesai', '>=', $today)
            ->count();

        // Pengajuan pending yang perlu persetujuan
        $pengajuanPending = Pengajuan::where('status', 'menunggu')->count();

        return response()->json([
            'success' => true,
            'data' => [
                'tanggal' => $today,
                'total_pegawai_aktif' => $totalPegawai,
                'hadir_tepat_waktu' => $hadirTepatWaktu,
                'terlambat' => $terlambat,
                'tugas_luar' => $tugasLuar,
                'izin_cuti' => $izinCuti,
                'pengajuan_menunggu' => $pengajuanPending,
            ],
        ]);
    }

    /**
     * Input presensi manual oleh admin jika pegawai terkendala.
     * Endpoint: POST /api/admin/absensi/manual
     */
    public function inputManual(Request $request): JsonResponse
    {
        $request->validate([
            'user_id' => 'required|exists:users,id',
            'tanggal' => 'required|date',
            'status' => 'required|in:hadir,terlambat,tidak_hadir,tugas_luar',
            'alasan_manual' => 'required|string|max:500',
        ]);

        $absensi = Absensi::updateOrCreate(
            [
                'user_id' => $request->input('user_id'),
                'tanggal' => $request->input('tanggal'),
                'metode' => 'manual',
            ],
            [
                'status' => $request->input('status'),
                'waktu_server' => now(),
                'is_manual' => true,
                'diinput_oleh' => $request->user()->id,
                'alasan_manual' => $request->input('alasan_manual'),
            ]
        );

        // Audit Log
        AuditLog::create([
            'user_id' => $request->user()->id,
            'aksi' => 'INPUT_ABSENSI_MANUAL',
            'entitas' => 'absensi',
            'entitas_id' => $absensi->id,
            'nilai_baru' => $absensi->toArray(),
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Presensi manual berhasil dicatat.',
            'data' => $absensi,
        ], 201);
    }
}
