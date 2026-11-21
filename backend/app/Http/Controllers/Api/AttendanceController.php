<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Attendance\ScanQrRequest;
use App\Http\Requests\Attendance\TugasLuarRequest;
use App\Models\Absensi;
use App\Models\FotoTugasLuar;
use App\Models\Pengajuan;
use App\Services\AttendanceService;
use App\Services\CloudinaryService;
use App\Services\GeofencingService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class AttendanceController extends Controller
{
    public function __construct(
        protected AttendanceService $attendanceService,
        protected GeofencingService $geofencingService
    ) {}

    /**
     * Presensi scan QR Code kantor.
     * Endpoint: POST /api/attendance/scan-qr
     */
    public function scanQr(ScanQrRequest $request): JsonResponse
    {
        $user = $request->user();
        $now = Carbon::now();
        $today = $now->toDateString();

        $lat = (float) $request->input('latitude');
        $lng = (float) $request->input('longitude');
        $akurasi = $request->filled('akurasi_meter') ? (float) $request->input('akurasi_meter') : null;
        $qrCode = (string) $request->input('qr_code');

        // 1. Ambil lokasi kantor aktif
        $office = $this->attendanceService->getActiveOffice();
        if (!$office) {
            $this->attendanceService->logAttempt(
                userId: $user->id,
                lokasiKantorId: null,
                metode: 'qr',
                hasil: 'gagal',
                alasanGagal: 'Konfigurasi kantor aktif belum tersedia di sistem.',
                lat: $lat,
                lng: $lng,
                akurasi: $akurasi,
                jarakM: null,
                waktuServer: $now
            );

            return response()->json([
                'success' => false,
                'message' => 'Konfigurasi lokasi kantor aktif belum disetup oleh admin.',
            ], 422);
        }

        // 2. Cek apakah sudah pernah presensi hari ini (apapun metodenya: QR, Tugas Luar, atau Manual)
        $existingAttendance = $this->attendanceService->getTodayAttendance($user->id, $today);
        if ($existingAttendance) {
            $metodeLabel = match ($existingAttendance->metode) {
                'tugas_luar' => 'Tugas Luar Kantor',
                'qr' => 'Pindai QR Code Kantor',
                'manual' => 'Presensi Manual',
                default => $existingAttendance->metode,
            };
            $waktuFormatted = $existingAttendance->waktu_server?->timezone('Asia/Jakarta')->format('H:i') . ' WIB';

            $this->attendanceService->logAttempt(
                userId: $user->id,
                lokasiKantorId: $office->id,
                metode: 'qr',
                hasil: 'gagal',
                alasanGagal: "Sudah melakukan presensi hari ini melalui {$metodeLabel} ({$waktuFormatted}).",
                lat: $lat,
                lng: $lng,
                akurasi: $akurasi,
                jarakM: null,
                waktuServer: $now
            );

            return response()->json([
                'success' => false,
                'message' => "Anda sudah melakukan presensi hari ini melalui {$metodeLabel} pukul {$waktuFormatted}. Presensi hanya dapat dilakukan 1 kali per hari.",
            ], 409);
        }

        // 3. Validasi QR Code kantor
        if (!$this->attendanceService->validateQrCode($qrCode, $office)) {
            $this->attendanceService->logAttempt(
                userId: $user->id,
                lokasiKantorId: $office->id,
                metode: 'qr',
                hasil: 'gagal',
                alasanGagal: 'QR Code kantor tidak valid atau tidak cocok.',
                lat: $lat,
                lng: $lng,
                akurasi: $akurasi,
                jarakM: null,
                waktuServer: $now
            );

            return response()->json([
                'success' => false,
                'message' => 'QR Code tidak valid atau bukan milik Kantor Desa Way Galih.',
            ], 422);
        }

        // 4. Kalkulasi Geofencing GPS (Formula Haversine)
        // Kebijakan radius diambil dari AttendanceService::radiusEfektif() agar
        // hanya ada SATU sumber kebenaran. Sebelumnya controller menghitung
        // ulang (radius + 15) secara manual sementara frontend memakai aturan
        // lain (radius + min(akurasi, 50)), sehingga keputusan di layar pegawai
        // berbeda dengan keputusan server.
        $radiusEfektif = $this->attendanceService->radiusEfektif($office);

        $geoCheck = $this->geofencingService->checkInsideRadius(
            $lat,
            $lng,
            (float) $office->latitude,
            (float) $office->longitude,
            $radiusEfektif
        );

        $jarakM = $geoCheck['distance'];

        // CATATAN: Auto-sync koordinat kantor dari scan Admin sudah DIHAPUS.
        // Sebelumnya, satu kali scan admin di luar radius akan memindahkan titik
        // kantor secara permanen ke posisi HP admin, tanpa audit log dan tanpa
        // konfirmasi. Kalibrasi koordinat sekarang hanya lewat
        // PATCH /api/admin/office-settings yang tercatat di AuditLog.

        if (!$geoCheck['is_inside']) {
            $this->attendanceService->logAttempt(
                userId: $user->id,
                lokasiKantorId: $office->id,
                metode: 'qr',
                hasil: 'gagal',
                alasanGagal: "Di luar radius kantor: {$jarakM} meter (Maks: {$office->radius_meter}m)",
                lat: $lat,
                lng: $lng,
                akurasi: $akurasi,
                jarakM: $jarakM,
                waktuServer: $now
            );

            return response()->json([
                'success' => false,
                'message' => "Posisi Anda berada di luar radius kantor ({$jarakM} meter dari kantor, batas maksimal {$radiusEfektif} meter).",
                'data' => [
                    'jarak_m' => $jarakM,
                    'radius_maks_m' => $radiusEfektif,
                    'radius_efektif_m' => $radiusEfektif,
                    'radius_meter' => (int) $office->radius_meter,
                    'buffer_meter' => AttendanceService::MAX_GPS_BUFFER_METERS,
                    'posisi_user' => ['lat' => $lat, 'lng' => $lng],
                    'posisi_kantor' => ['lat' => (float) $office->latitude, 'lng' => (float) $office->longitude],
                    'updated_at' => $office->updated_at?->toIso8601String(),
                ],
            ], 422);
        }

        // 5. Validasi Jendela Jam Kerja Kantor & Tentukan status kehadiran
        $statusCheck = $this->attendanceService->determineAttendanceStatus($now, $office);

        if (!$statusCheck['is_allowed']) {
            $this->attendanceService->logAttempt(
                userId: $user->id,
                lokasiKantorId: $office->id,
                metode: 'qr',
                hasil: 'gagal',
                alasanGagal: $statusCheck['message'],
                lat: $lat,
                lng: $lng,
                akurasi: $akurasi,
                jarakM: $jarakM,
                waktuServer: $now
            );

            return response()->json([
                'success' => false,
                'message' => $statusCheck['message'],
                'data' => [
                    'jam_masuk' => $office->jam_masuk,
                    'jam_pulang' => $office->jam_pulang,
                    'toleransi_terlambat_menit' => $office->toleransi_terlambat_menit,
                    'waktu_saat_ini' => $now->timezone('Asia/Jakarta')->format('H:i:s') . ' WIB',
                ],
            ], 422);
        }

        $status = $statusCheck['status'];
        $deskripsi = $statusCheck['deskripsi'];

        // 6. Simpan transaksi absensi & percobaan berhasil
        return DB::transaction(function () use ($user, $office, $today, $status, $deskripsi, $statusCheck, $now, $lat, $lng, $akurasi, $jarakM) {
            $absensi = Absensi::create([
                'user_id' => $user->id,
                'lokasi_kantor_id' => $office->id,
                'tanggal' => $today,
                'metode' => 'qr',
                'status' => $status,
                'waktu_server' => $now,
                'latitude' => $lat,
                'longitude' => $lng,
                'akurasi_meter' => $akurasi,
                'jarak_ke_kantor_m' => $jarakM,
                'deskripsi' => $deskripsi,
                'is_manual' => false,
            ]);

            $this->attendanceService->logAttempt(
                userId: $user->id,
                lokasiKantorId: $office->id,
                metode: 'qr',
                hasil: 'berhasil',
                alasanGagal: null,
                lat: $lat,
                lng: $lng,
                akurasi: $akurasi,
                jarakM: $jarakM,
                waktuServer: $now,
                absensiId: $absensi->id
            );

            return response()->json([
                'success' => true,
                'message' => $status === 'terlambat'
                    ? 'Presensi berhasil dicatat (Status: Terlambat).'
                    : 'Presensi berhasil dicatat (Tepat Waktu).',
                'data' => [
                    'id' => $absensi->id,
                    'tanggal' => $absensi->tanggal->format('Y-m-d'),
                    'status' => $absensi->status,
                    'waktu' => $absensi->waktu_server->timezone('Asia/Jakarta')->format('H:i:s'),
                    'metode' => $absensi->metode,
                    'jarak_ke_kantor_m' => $absensi->jarak_ke_kantor_m,
                    'kantor' => $office->nama,
                ],
            ], 201);
        });
    }

    /**
     * Presensi Tugas Luar kantor dengan lampiran foto/surat tugas.
     * Sesuai PRD (FR-ATT-05 & FR-ATT-06): Waktu server Laravel, langsung Hadir tanpa perlu approval admin.
     * Endpoint: POST /api/attendance/tugas-luar
     */
    public function submitTugasLuar(TugasLuarRequest $request): JsonResponse
    {
        $user = $request->user();
        $now = Carbon::now();
        $today = $now->toDateString();

        // 1. Cek apakah sudah pernah melakukan presensi hari ini (apapun metodenya: QR, Tugas Luar, atau Manual)
        $existingAttendance = $this->attendanceService->getTodayAttendance($user->id, $today);
        if ($existingAttendance) {
            $metodeLabel = match ($existingAttendance->metode) {
                'qr' => 'Pindai QR Code Kantor',
                'tugas_luar' => 'Tugas Luar Kantor',
                'manual' => 'Presensi Manual',
                default => $existingAttendance->metode,
            };
            $waktuFormatted = $existingAttendance->waktu_server?->timezone('Asia/Jakarta')->format('H:i') . ' WIB';

            return response()->json([
                'success' => false,
                'message' => "Anda sudah melakukan presensi hari ini melalui {$metodeLabel} pukul {$waktuFormatted}. Presensi hanya dapat dilakukan 1 kali per hari.",
            ], 409);
        }

        // Minimal salah satu bukti lampiran foto harus ada
        if (
            !$request->hasFile('foto_kegiatan') &&
            !$request->hasFile('surat_tugas') &&
            !$request->hasFile('foto_depan') &&
            !$request->hasFile('foto_belakang')
        ) {
            return response()->json([
                'success' => false,
                'message' => 'Wajib melampirkan minimal satu foto bukti kegiatan tugas luar atau surat tugas.',
            ], 422);
        }

        $lat = $request->filled('latitude') ? (float) $request->input('latitude') : null;
        $lng = $request->filled('longitude') ? (float) $request->input('longitude') : null;
        $akurasi = $request->filled('akurasi_meter') ? (float) $request->input('akurasi_meter') : null;

        // 2. Validasi Geofence: Tugas Luar WAJIB terbukti dilakukan DI LUAR radius kantor.
        // Tanpa validasi ini, pegawai dapat memakai menu Tugas Luar untuk absen dari rumah
        // dan seluruh sistem geofencing menjadi tidak berarti.
        if ($lat === null || $lng === null) {
            return response()->json([
                'success' => false,
                'message' => 'Koordinat GPS wajib dikirim untuk presensi Tugas Luar, agar dapat dibuktikan Anda berada di luar kantor.',
            ], 422);
        }

        $office = $this->attendanceService->getActiveOffice();
        if (!$office) {
            return response()->json([
                'success' => false,
                'message' => 'Konfigurasi lokasi kantor aktif belum disetup oleh admin.',
            ], 422);
        }

        $geoCheck = $this->attendanceService->checkOutsideRadius($lat, $lng, $office);

        if (!$geoCheck['is_outside']) {
            $jarak = $geoCheck['distance'];

            $this->attendanceService->logAttempt(
                userId: $user->id,
                lokasiKantorId: $office->id,
                metode: 'tugas_luar',
                hasil: 'gagal',
                alasanGagal: "Tugas luar ditolak: masih di dalam radius kantor ({$jarak} meter).",
                lat: $lat,
                lng: $lng,
                akurasi: $akurasi,
                jarakM: $jarak,
                waktuServer: $now
            );

            return response()->json([
                'success' => false,
                'message' => "Presensi Tugas Luar ditolak. Anda terdeteksi masih berada di dalam radius kantor ({$jarak} meter dari kantor, batas {$geoCheck['radius_efektif']} meter). Gunakan pindai QR Code kantor untuk presensi di dalam kantor.",
                'data' => [
                    'jarak_m' => $jarak,
                    'radius_maks_m' => $geoCheck['radius_efektif'],
                    'radius_efektif_m' => $geoCheck['radius_efektif'],
                    'radius_meter' => $geoCheck['radius'],
                    'buffer_meter' => AttendanceService::MAX_GPS_BUFFER_METERS,
                ],
            ], 422);
        }

        return DB::transaction(function () use ($request, $user, $today, $now, $lat, $lng, $akurasi, $geoCheck) {
            // Jika sudah ada baris Tugas Luar untuk hari ini, itu berarti baris
            // tersebut sudah DITOLAK admin (kalau sah, sudah dicegah di atas oleh
            // getTodayAttendance). Ganti baris lama agar pegawai bisa memperbaiki
            // bukti tanpa melanggar unique index (user_id, tanggal, metode).
            $existingTugasLuar = Absensi::where('user_id', $user->id)
                ->whereDate('tanggal', $today)
                ->where('metode', 'tugas_luar')
                ->first();

            if ($existingTugasLuar) {
                // Hapus foto lama agar tidak menumpuk dengan bukti baru.
                $existingTugasLuar->fotoTugasLuar()->delete();
                $existingTugasLuar->delete();
            }

            // 2. Buat record presensi (metode: tugas_luar, status: hadir)
            $absensi = Absensi::create([
                'user_id' => $user->id,
                'lokasi_kantor_id' => null,
                'tanggal' => $today,
                'metode' => 'tugas_luar',
                'status' => 'hadir',
                'status_verifikasi' => 'disetujui', // Auto-terima Hadir di awal (bisa ditolak manual oleh admin)
                'waktu_server' => $now,
                'latitude' => $lat,
                'longitude' => $lng,
                'akurasi_meter' => $akurasi,
                'jarak_ke_kantor_m' => $geoCheck['distance'],
                'deskripsi' => $request->input('deskripsi'),
                'is_manual' => false,
            ]);

            $savedPhotos = [];
            $photoFields = [
                'foto_kegiatan' => 'kegiatan',
                'surat_tugas' => 'surat_tugas',
                'foto_depan' => 'selfie',
                'foto_belakang' => 'aktivitas',
            ];

            foreach ($photoFields as $field => $tipe) {
                if ($request->hasFile($field)) {
                    $file = $request->file($field);
                    $uploadRes = CloudinaryService::upload($file, 'tugas_luar/' . $today);

                    $foto = FotoTugasLuar::create([
                        'absensi_id' => $absensi->id,
                        'tipe_foto' => $tipe,
                        'file_path' => $uploadRes['path'],
                    ]);

                    $savedPhotos[] = [
                        'id' => $foto->id,
                        'tipe' => $tipe,
                        'url' => $uploadRes['url'],
                    ];
                }
            }

            return response()->json([
                'success' => true,
                'message' => 'Presensi Tugas Luar berhasil disimpan (Status: Hadir).',
                'data' => [
                    'id' => $absensi->id,
                    'tanggal' => $absensi->tanggal->format('Y-m-d'),
                    'status' => $absensi->status,
                    'metode' => $absensi->metode,
                    'waktu' => $absensi->waktu_server->timezone('Asia/Jakarta')->format('H:i:s'),
                    'deskripsi' => $absensi->deskripsi,
                    'foto' => $savedPhotos,
                ],
            ], 201);
        });
    }

    /**
     * Cek status absensi user login hari ini (apakah sudah scan QR atau tugas luar).
     * Endpoint: GET /api/attendance/today
     */
    public function today(\Illuminate\Http\Request $request): JsonResponse
    {
        $user = $request->user();
        $today = Carbon::today()->toDateString();

        $absensiList = Absensi::with(['lokasiKantor', 'fotoTugasLuar'])
            ->where('user_id', $user->id)
            ->whereDate('tanggal', $today)
            ->get();

        $scanQr = $absensiList->firstWhere('metode', 'qr');
        $tugasLuar = $absensiList->firstWhere('metode', 'tugas_luar');
        $manual = $absensiList->firstWhere('metode', 'manual');

        // Presensi yang DITOLAK admin tidak dihitung sebagai kehadiran, tetapi
        // datanya tetap dikirim agar UI bisa menampilkan alasan penolakan dan
        // pegawai tahu bahwa ia masih boleh presensi ulang hari ini.
        $sahList = $absensiList->filter(
            fn($a) => ($a->status_verifikasi ?? null) !== 'ditolak'
        );

        // Cuti / izin yang sudah disetujui dan mencakup hari ini.
        // Dipakai UI untuk menampilkan status "Izin / Cuti" dan mencegah
        // pegawai mengira dirinya tidak hadir tanpa alasan.
        $izinCutiHariIni = Pengajuan::where('user_id', $user->id)
            ->where('status', 'disetujui')
            ->whereDate('tanggal_mulai', '<=', $today)
            ->whereDate('tanggal_selesai', '>=', $today)
            ->first();

        return response()->json([
            'success' => true,
            'data' => [
                'tanggal' => $today,
                'has_attended' => $sahList->isNotEmpty(),
                'boleh_presensi_ulang' => $sahList->isEmpty(),
                'izin_cuti' => $izinCutiHariIni ? [
                    'id' => $izinCutiHariIni->id,
                    'jenis' => $izinCutiHariIni->jenis,
                    'status' => $izinCutiHariIni->status,
                    'tanggal_mulai' => $izinCutiHariIni->tanggal_mulai?->format('Y-m-d'),
                    'tanggal_selesai' => $izinCutiHariIni->tanggal_selesai?->format('Y-m-d'),
                    'keterangan' => $izinCutiHariIni->keterangan,
                ] : null,
                'scan_qr' => $scanQr ? [
                    'id' => $scanQr->id,
                    'status' => $scanQr->status,
                    'waktu' => $scanQr->waktu_server?->timezone('Asia/Jakarta')->format('H:i:s'),
                    'jarak_ke_kantor_m' => $scanQr->jarak_ke_kantor_m,
                    'kantor' => $scanQr->lokasiKantor?->nama,
                ] : null,
                'tugas_luar' => $tugasLuar ? [
                    'id' => $tugasLuar->id,
                    'status' => $tugasLuar->status,
                    'status_verifikasi' => $tugasLuar->status_verifikasi ?? 'disetujui',
                    'alasan_penolakan' => $tugasLuar->alasan_penolakan,
                    'waktu' => $tugasLuar->waktu_server?->timezone('Asia/Jakarta')->format('H:i:s'),
                    'deskripsi' => $tugasLuar->deskripsi,
                    'foto' => $tugasLuar->fotoTugasLuar->map(fn($f) => [
                        'id' => $f->id,
                        'tipe' => $f->tipe_foto,
                        'url' => str_starts_with($f->file_path, 'http') ? $f->file_path : Storage::disk('public')->url($f->file_path),
                    ]),
                ] : null,
                'manual' => $manual ? [
                    'id' => $manual->id,
                    'status' => $manual->status,
                    'waktu' => $manual->waktu_server?->timezone('Asia/Jakarta')->format('H:i:s'),
                    'alasan' => $manual->alasan_manual,
                ] : null,
            ],
        ]);
    }

    /**
     * Ambil daftar presensi bulanan dengan filter bulan dan tahun untuk kalender riwayat.
     * Endpoint: GET /api/attendance/history?bulan=11&tahun=2026
     */
    public function history(\Illuminate\Http\Request $request): JsonResponse
    {
        $user = $request->user();
        $now = Carbon::now();

        $bulan = (int) $request->query('bulan', $now->month);
        $tahun = (int) $request->query('tahun', $now->year);

        $absensi = Absensi::with(['lokasiKantor', 'fotoTugasLuar'])
            ->where('user_id', $user->id)
            ->whereYear('tanggal', $tahun)
            ->whereMonth('tanggal', $bulan)
            ->orderBy('tanggal', 'desc')
            ->orderBy('waktu_server', 'desc')
            ->get();

        // Rekapitulasi ringkasan kehadiran bulanan.
        // Presensi Tugas Luar yang DITOLAK admin tidak dihitung sebagai kehadiran.
        $tidakDitolak = fn($item) => ($item->status_verifikasi ?? null) !== 'ditolak';

        // Cuti/izin yang SUDAH DISETUJUI dan beririsan dengan bulan yang diminta.
        // Sebelumnya rekap selalu melaporkan 0 cuti karena pengajuan tidak pernah
        // dihitung sama sekali.
        $totalIzinCuti = Pengajuan::where('user_id', $user->id)
            ->where('status', 'disetujui')
            ->where(function ($q) use ($tahun, $bulan) {
                $awalBulan = Carbon::create($tahun, $bulan, 1)->startOfMonth();
                $akhirBulan = (clone $awalBulan)->endOfMonth();

                $q->whereBetween('tanggal_mulai', [$awalBulan->toDateString(), $akhirBulan->toDateString()])
                  ->orWhereBetween('tanggal_selesai', [$awalBulan->toDateString(), $akhirBulan->toDateString()])
                  // rentang yang menutupi seluruh bulan
                  ->orWhere(function ($q2) use ($awalBulan, $akhirBulan) {
                      $q2->where('tanggal_mulai', '<=', $awalBulan->toDateString())
                         ->where('tanggal_selesai', '>=', $akhirBulan->toDateString());
                  });
            })
            ->count();

        $rekap = [
            'totalHadir' => $absensi->filter($tidakDitolak)->where('status', 'hadir')->where('metode', 'qr')->count(),
            'totalTerlambat' => $absensi->filter($tidakDitolak)->where('status', 'terlambat')->count(),
            'totalTugasLuar' => $absensi->filter($tidakDitolak)->where('metode', 'tugas_luar')->count(),
            'totalIzinCuti' => $totalIzinCuti,
            'totalSemua' => $absensi->filter($tidakDitolak)->count(),
        ];

        $items = $absensi->map(function ($item) {
            $statusLabel = strtoupper($item->status);
            if ($item->metode === 'tugas_luar' && $item->status_verifikasi === 'ditolak') {
                $statusLabel = 'DITOLAK';
            }

            return [
                'id' => $item->id,
                'tanggal' => $item->tanggal?->format('Y-m-d'),
                'jam' => $item->waktu_server?->timezone('Asia/Jakarta')->format('H:i') . ' WIB',
                'status' => $statusLabel,
                'status_verifikasi' => $item->status_verifikasi ?? 'disetujui',
                'alasan_penolakan' => $item->alasan_penolakan,
                'metode' => match ($item->metode) {
                    'qr' => 'QR Code Kantor',
                    'tugas_luar' => 'Tugas Luar',
                    'manual' => 'Presensi Manual',
                    default => $item->metode,
                },
                'keterangan' => match ($item->metode) {
                    'tugas_luar' => $item->status_verifikasi === 'ditolak'
                        ? ('Ditolak Admin: ' . ($item->alasan_penolakan ?: 'Bukti tidak sesuai'))
                        : 'Tugas Luar Kantor',
                    'manual' => $item->alasan_manual ?? 'Input Manual Admin',
                    default => $item->status === 'terlambat' ? 'Terlambat' : 'Tepat Waktu',
                },
                'lokasi' => $item->metode === 'tugas_luar'
                    ? ($item->deskripsi ?? 'Tugas Luar')
                    : ($item->lokasiKantor?->nama ?? 'Balai Desa Way Galih') . ($item->jarak_ke_kantor_m ? " (Radius {$item->jarak_ke_kantor_m}m)" : ''),
                'detailTugas' => $item->deskripsi,
                'foto' => $item->fotoTugasLuar->map(fn($f) => [
                    'id' => $f->id,
                    'tipe' => $f->tipe_foto,
                    'url' => str_starts_with($f->file_path, 'http') ? $f->file_path : Storage::disk('public')->url($f->file_path),
                ]),
            ];
        });

        return response()->json([
            'success' => true,
            'periode' => sprintf('%04d-%02d', $tahun, $bulan),
            'rekap' => $rekap,
            'data' => $items,
        ]);
    }
}
