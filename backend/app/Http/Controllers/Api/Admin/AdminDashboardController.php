<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Absensi;
use App\Models\AuditLog;
use App\Models\LokasiKantor;
use App\Models\Pengajuan;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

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
        $totalKadus = User::where('status_akun', 'Aktif')->where('jabatan', 'like', '%Dusun%')->count();
        $totalPerangkat = max(0, $totalPegawai - $totalKadus);

        // Absensi hari ini.
        // PENTING: presensi Tugas Luar yang DITOLAK admin (status_verifikasi =
        // 'ditolak') TIDAK dihitung sebagai kehadiran. Sebelumnya baris yang
        // sudah dibatalkan tetap dihitung, sehingga dasbor melaporkan kehadiran
        // yang sebenarnya tidak sah.
        $sahSaja = fn($q) => $q->where('status_verifikasi', '!=', 'ditolak')
                                ->orWhereNull('status_verifikasi');

        $hadirTepatWaktu = Absensi::where('tanggal', $today)
            ->where('status', 'hadir')
            ->where('metode', '!=', 'tugas_luar')
            ->where($sahSaja)
            ->count();

        $terlambat = Absensi::where('tanggal', $today)
            ->where('status', 'terlambat')
            ->where($sahSaja)
            ->count();

        $tugasLuar = Absensi::where('tanggal', $today)
            ->where('metode', 'tugas_luar')
            ->where($sahSaja)
            ->count();

        $totalHadir = $hadirTepatWaktu + $terlambat + $tugasLuar;

        // Pengajuan aktif hari ini yang sudah disetujui
        $izinCuti = Pengajuan::where('status', 'disetujui')
            ->whereDate('tanggal_mulai', '<=', $today)
            ->whereDate('tanggal_selesai', '>=', $today)
            ->count();

        // Pengajuan pending yang perlu persetujuan
        $pengajuanPending = Pengajuan::where('status', 'menunggu')->count();

        // Data kantor aktif
        $office = LokasiKantor::where('is_active', true)->first();

        return response()->json([
            'success' => true,
            'data' => [
                'tanggal' => $today,
                'total_pegawai' => $totalPegawai,
                'total_perangkat' => $totalPerangkat,
                'total_kadus' => $totalKadus,
                'hadir_hari_ini' => $totalHadir,
                'hadir_tepat_waktu' => $hadirTepatWaktu,
                'terlambat' => $terlambat,
                'tugas_luar' => $tugasLuar,
                'izin_cuti' => $izinCuti,
                'pengajuan_menunggu' => $pengajuanPending,
                'office' => $office,
            ],
        ]);
    }

    /**
     * Mengambil aliran presensi masuk hari ini (Log Presensi Pagi Ini) beserta foto tugas luar.
     * Endpoint: GET /api/admin/today-presensi
     */
    public function todayPresensi(Request $request): JsonResponse
    {
        $today = Carbon::today()->toDateString();

        $absensi = Absensi::with(['user:id,name,email,avatar,jabatan', 'fotoTugasLuar', 'diverifikasiOleh:id,name'])
            ->where('tanggal', $today)
            ->orderBy('waktu_server', 'desc')
            ->limit(30)
            ->get();

        $items = $absensi->map(function ($item) {
            $waktuWib = $item->waktu_server?->timezone('Asia/Jakarta')->format('H:i:s') ?? '-';
            
            $fotoList = $item->fotoTugasLuar->map(function ($f) {
                return [
                    'id' => $f->id,
                    'tipe' => $f->tipe_foto,
                    'file_path' => $f->file_path,
                    'url' => str_starts_with($f->file_path, 'http') ? $f->file_path : Storage::disk('public')->url($f->file_path),
                ];
            });

            return [
                'id' => $item->id,
                'user_id' => $item->user_id,
                'name' => $item->user?->name ?? 'Aparatur Desa',
                'email' => $item->user?->email,
                'avatar' => $item->user?->avatar,
                'jabatan' => $item->user?->jabatan ?? 'Aparatur Desa',
                'waktu' => $waktuWib . ' WIB',
                'metode' => $item->metode,
                'status' => $item->status,
                'status_verifikasi' => $item->status_verifikasi ?? 'disetujui',
                'alasan_penolakan' => $item->alasan_penolakan,
                'diverifikasi_oleh_nama' => $item->diverifikasiOleh?->name,
                'waktu_verifikasi' => $item->waktu_verifikasi?->timezone('Asia/Jakarta')->format('H:i:s'),
                'jarak_ke_kantor_m' => $item->jarak_ke_kantor_m,
                'is_late' => $item->status === 'terlambat',
                'keterangan' => match ($item->metode) {
                    'qr' => 'QR Kantor (Lobi)',
                    'tugas_luar' => $item->status_verifikasi === 'ditolak' ? 'Tugas Luar (Ditolak Admin)' : 'Tugas Luar Kantor',
                    'manual' => $item->alasan_manual ?? 'Input Manual Admin',
                    default => 'Presensi Mandiri'
                },
                'foto_tugas_luar' => $fotoList,
            ];
        });

        return response()->json([
            'success' => true,
            'data' => $items,
        ]);
    }

    /**
     * Memperbarui batas radius & konfigurasi kantor aktif.
     * Endpoint: PATCH /api/admin/office-settings
     */
    public function updateOfficeSettings(Request $request): JsonResponse
    {
        $request->validate([
            'latitude' => 'nullable|numeric|between:-90,90',
            'longitude' => 'nullable|numeric|between:-180,180',
            'radius_meter' => 'required|integer|min:10|max:50000',
            'jam_masuk' => 'nullable|string',
            'jam_pulang' => 'nullable|string',
            'toleransi_terlambat_menit' => 'nullable|integer|min:0|max:120',
            'qr_code_value' => 'nullable|string|max:255',
        ]);

        $office = LokasiKantor::where('is_active', true)->first();
        if (!$office) {
            $office = LokasiKantor::create([
                'nama' => 'Kantor Desa Way Galih',
                'latitude' => -5.35905000,
                'longitude' => 105.30013700,
                'radius_meter' => 150,
                'qr_code_value' => 'WAY-GALIH-PRESENSI-2026',
                'jam_masuk' => '08:00:00',
                'jam_pulang' => '16:00:00',
                'toleransi_terlambat_menit' => 15,
                'is_active' => true,
            ]);
        }

        $oldData = $office->toArray();

        $office->update($request->only([
            'latitude',
            'longitude',
            'radius_meter',
            'jam_masuk',
            'jam_pulang',
            'toleransi_terlambat_menit',
            'qr_code_value',
        ]));

        // Catat ke Audit Trail
        AuditLog::create([
            'user_id' => $request->user()->id,
            'aksi' => 'KALIBRASI_GEOFENCE',
            'entitas' => 'lokasi_kantor',
            'entitas_id' => $office->id,
            'nilai_lama' => $oldData,
            'nilai_baru' => $office->toArray(),
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Konfigurasi batas radius & jam kerja berhasil disimpan.',
            'data' => $office,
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

        $userId = (int) $request->input('user_id');
        $tanggal = $request->input('tanggal');

        // BUG YANG DIPERBAIKI: dulu input manual selalu membuat/menimpa baris
        // metode 'manual' tanpa mengecek presensi sah lain, sehingga 1 pegawai
        // bisa punya 2 presensi sah di hari yang sama (mis. sudah scan QR, lalu
        // ditambah manual). Sekarang dilindungi aturan 1 presensi sah per hari.
        $manualSebelumnya = Absensi::where('user_id', $userId)
            ->whereDate('tanggal', $tanggal)
            ->where('metode', 'manual')
            ->first();

        if (!$manualSebelumnya) {
            // Tidak ada baris manual: pastikan belum ada presensi SAH lain
            // (QR / Tugas Luar yang tidak ditolak).
            $sudahPresensiSah = Absensi::where('user_id', $userId)
                ->whereDate('tanggal', $tanggal)
                ->where(function ($q) {
                    $q->where('status_verifikasi', '!=', 'ditolak')
                      ->orWhereNull('status_verifikasi');
                })
                ->exists();

            if ($sudahPresensiSah) {
                return response()->json([
                    'success' => false,
                    'message' => 'Pegawai ini sudah memiliki presensi sah pada tanggal tersebut. Input manual tidak dapat ditambahkan agar tidak terjadi presensi ganda.',
                ], 409);
            }
        }

        $absensi = $manualSebelumnya
            ? tap($manualSebelumnya)->update([
                'status' => $request->input('status'),
                'waktu_server' => now(),
                'is_manual' => true,
                'diinput_oleh' => $request->user()->id,
                'alasan_manual' => $request->input('alasan_manual'),
            ])
            : Absensi::create([
                'user_id' => $userId,
                'lokasi_kantor_id' => null,
                'tanggal' => $tanggal,
                'metode' => 'manual',
                'status' => $request->input('status'),
                'waktu_server' => now(),
                'is_manual' => true,
                'diinput_oleh' => $request->user()->id,
                'alasan_manual' => $request->input('alasan_manual'),
            ]);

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

    /**
     * Verifikasi atau tolak presensi tugas luar kantor oleh Admin.
     * Secara bawaan tugas luar auto-terima hadir, namun dapat ditolak manual oleh Admin jika bukti tidak valid.
     * Endpoint: PATCH /api/admin/absensi/{id}/verifikasi-tugas-luar
     */
    public function verifikasiTugasLuar(Request $request, int $id): JsonResponse
    {
        $request->validate([
            'action' => 'required|in:tolak,setujui',
            'alasan_penolakan' => 'required_if:action,tolak|nullable|string|max:500',
        ]);

        $absensi = Absensi::with(['user:id,name,email', 'fotoTugasLuar'])->find($id);

        if (!$absensi) {
            return response()->json([
                'success' => false,
                'message' => 'Data presensi tidak ditemukan.',
            ], 404);
        }

        if ($absensi->metode !== 'tugas_luar') {
            return response()->json([
                'success' => false,
                'message' => 'Hanya presensi metode tugas luar yang dapat diverifikasi/ditolak melalui alur ini.',
            ], 422);
        }

        $oldStatus = $absensi->status;
        $oldVerifikasi = $absensi->status_verifikasi;
        $admin = $request->user();

        if ($request->input('action') === 'tolak') {
            $absensi->status_verifikasi = 'ditolak';
            $absensi->status = 'tidak_hadir';
            $absensi->alasan_penolakan = $request->input('alasan_penolakan');
            $absensi->diverifikasi_oleh = $admin->id;
            $absensi->waktu_verifikasi = now();
            $pesan = 'Presensi tugas luar berhasil ditolak.';
        } else {
            $absensi->status_verifikasi = 'disetujui';
            $absensi->status = 'hadir';
            $absensi->alasan_penolakan = null;
            $absensi->diverifikasi_oleh = $admin->id;
            $absensi->waktu_verifikasi = now();
            $pesan = 'Presensi tugas luar berhasil disetujui / dipulihkan kembali.';
        }

        $absensi->save();

        // Audit Trail
        AuditLog::create([
            'user_id' => $admin->id,
            'aksi' => $request->input('action') === 'tolak' ? 'TOLAK_TUGAS_LUAR' : 'SETUJUI_TUGAS_LUAR',
            'entitas' => 'absensi',
            'entitas_id' => $absensi->id,
            'nilai_lama' => [
                'status' => $oldStatus,
                'status_verifikasi' => $oldVerifikasi,
            ],
            'nilai_baru' => [
                'status' => $absensi->status,
                'status_verifikasi' => $absensi->status_verifikasi,
                'alasan_penolakan' => $absensi->alasan_penolakan,
                'diverifikasi_oleh' => $admin->id,
            ],
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'success' => true,
            'message' => $pesan,
            'data' => [
                'id' => $absensi->id,
                'status' => $absensi->status,
                'status_verifikasi' => $absensi->status_verifikasi,
                'alasan_penolakan' => $absensi->alasan_penolakan,
                'diverifikasi_oleh' => $admin->id,
                'diverifikasi_oleh_nama' => $admin->name,
                'waktu_verifikasi' => $absensi->waktu_verifikasi?->timezone('Asia/Jakarta')->format('H:i:s'),
            ],
        ]);
    }
}
