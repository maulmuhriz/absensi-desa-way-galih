<?php

namespace App\Services;

use App\Models\Absensi;
use App\Models\LokasiKantor;
use App\Models\PercobaanAbsensi;
use App\Models\User;
use Carbon\Carbon;

class AttendanceService
{
    /**
     * Toleransi maksimum (meter) untuk ketidakpastian sinyal GPS perangkat.
     *
     * PENTING: nilai ini adalah konstanta server dan TIDAK BOLEH berasal dari
     * input client. Sebelumnya controller memakai `akurasi_meter` yang dikirim
     * client, sehingga pegawai bisa mengirim angka besar (mis. 50) untuk
     * memperlebar radius efektif kantor dan absen dari kejauhan.
     */
    public const MAX_GPS_BUFFER_METERS = 15;

    /**
     * Satu-satunya sumber kebijakan radius efektif.
     *
     * Frontend TIDAK BOLEH menghitung ulang nilai ini; nilainya dikirim lewat
     * GET /api/office/active (radius_efektif_m) dan disertakan pada setiap
     * penolakan presensi. Dengan begitu keputusan yang dilihat pegawai di layar
     * selalu identik dengan keputusan yang diambil server.
     */
    public function radiusEfektif(LokasiKantor $office): int
    {
        return (int) $office->radius_meter + self::MAX_GPS_BUFFER_METERS;
    }

    public function __construct(
        protected GeofencingService $geofencingService
    ) {}

    /**
     * Mendapatkan lokasi kantor aktif saat ini.
     */
    public function getActiveOffice(): ?LokasiKantor
    {
        return LokasiKantor::where('is_active', true)->first();
    }

    /**
     * Validasi kecocokan nilai QR code dengan kantor aktif.
     */
    public function validateQrCode(string $qrCode, LokasiKantor $office): bool
    {
        return $office->qr_code_value === trim($qrCode);
    }

    /**
     * Memeriksa jendela waktu presensi dan menentukan status kehadiran.
     *
     * Aturan Jam Kerja Kantor Desa Way Galih:
     * - Jam Masuk Resmi: 08:00:00 WIB (dapat disetel admin)
     * - Batas Toleransi Masuk: Jam Masuk + toleransi_terlambat_menit (default: 08:15:00 WIB)
     * - Jam Pulang Kantor: 16:00:00 WIB (dapat disetel admin)
     * - Sesi Presensi Masuk Pagi Dibuka: 90 menit sebelum jam masuk (default: 06:30:00 WIB)
     */
    public function determineAttendanceStatus(Carbon $time, LokasiKantor $office): array
    {
        $jamMasuk = Carbon::parse($time->format('Y-m-d') . ' ' . $office->jam_masuk);
        $batasToleransi = (clone $jamMasuk)->addMinutes($office->toleransi_terlambat_menit);
        $jamPulang = Carbon::parse($time->format('Y-m-d') . ' ' . ($office->jam_pulang ?: '16:00:00'));

        // Sesi presensi masuk dibuka 90 menit sebelum jam masuk (misal 06:30 WIB jika masuk 08:00)
        $jamBuka = (clone $jamMasuk)->subMinutes(90);

        // 1. Jika scan sebelum jam buka presensi pagi (misal tengah malam 00:00 s.d. 06:30 WIB)
        if ($time->lessThan($jamBuka)) {
            return [
                'is_allowed' => false,
                'status' => 'belum_buka',
                'deskripsi' => 'Presensi belum dibuka',
                'message' => "Presensi masuk belum dibuka. Jam kerja Kantor Desa Way Galih adalah pukul {$office->jam_masuk} s/d {$office->jam_pulang} WIB (Presensi masuk dibuka mulai pukul {$jamBuka->format('H:i')} WIB).",
            ];
        }

        // 2. Jika scan setelah jam kerja kantor selesai (setelah 16:00 WIB)
        if ($time->greaterThan($jamPulang)) {
            return [
                'is_allowed' => false,
                'status' => 'sudah_tutup',
                'deskripsi' => 'Jam kerja telah selesai',
                'message' => "Layanan presensi masuk hari ini sudah ditutup. Jam kerja Kantor Desa Way Galih telah selesai pada pukul {$office->jam_pulang} WIB.",
            ];
        }

        // 3. Jika scan setelah batas toleransi jam masuk (08:15:01 s.d. 16:00 WIB)
        if ($time->greaterThan($batasToleransi)) {
            return [
                'is_allowed' => true,
                'status' => 'terlambat',
                'deskripsi' => 'Presensi terlambat',
                'message' => 'Presensi berhasil dicatat (Status: Terlambat).',
            ];
        }

        // 4. Jika scan tepat waktu (antara 06:30 s.d. 08:15 WIB)
        return [
            'is_allowed' => true,
            'status' => 'hadir',
            'deskripsi' => 'Presensi tepat waktu',
            'message' => 'Presensi berhasil dicatat (Tepat Waktu).',
        ];
    }

    /**
     * Mengecek apakah user sudah melakukan absensi untuk metode tertentu hari ini.
     */
    public function hasAttendedToday(int $userId, string $metode, ?string $tanggal = null): bool
    {
        $date = $tanggal ?? Carbon::today()->toDateString();

        return Absensi::where('user_id', $userId)
            ->whereDate('tanggal', $date)
            ->where('metode', $metode)
            ->exists();
    }

    /**
     * Mendapatkan data presensi SAH user hari ini (jika sudah ada, apapun metodenya).
     *
     * Memastikan aturan integritas: 1 pegawai hanya dapat presensi 1 kali per hari.
     *
     * PENTING: presensi Tugas Luar yang DITOLAK admin (status_verifikasi = 'ditolak')
     * tidak dihitung sebagai kehadiran. Sebelumnya baris yang sudah dibatalkan tetap
     * dianggap "sudah absen", sehingga pegawai tidak bisa absen QR maupun mengirim
     * ulang Tugas Luar di hari yang sama — padahal presensinya sudah dibatalkan.
     */
    public function getTodayAttendance(int $userId, ?string $tanggal = null): ?Absensi
    {
        $date = $tanggal ?? Carbon::today()->toDateString();

        return Absensi::with('lokasiKantor')
            ->where('user_id', $userId)
            ->whereDate('tanggal', $date)
            ->where(function ($q) {
                // Semua presensi dianggap sah KECUALI tugas luar yang ditolak admin.
                $q->where('status_verifikasi', '!=', 'ditolak')
                  ->orWhereNull('status_verifikasi');
            })
            ->first();
    }

    /**
     * Mengecek apakah user sudah melakukan absensi SAH (apapun metodenya) hari ini.
     * Presensi yang ditolak admin tidak dihitung.
     */
    public function hasAnyAttendanceToday(int $userId, ?string $tanggal = null): bool
    {
        $date = $tanggal ?? Carbon::today()->toDateString();

        return Absensi::where('user_id', $userId)
            ->whereDate('tanggal', $date)
            ->where(function ($q) {
                $q->where('status_verifikasi', '!=', 'ditolak')
                  ->orWhereNull('status_verifikasi');
            })
            ->exists();
    }

    /**
     * Memeriksa apakah koordinat pegawai terbukti berada DI LUAR radius kantor.
     *
     * Dipakai untuk memvalidasi presensi Tugas Luar: pegawai hanya boleh
     * memakai metode ini jika benar-benar bertugas di luar kantor. Tanpa
     * validasi ini, menu Tugas Luar menjadi jalan pintas untuk absen dari
     * rumah (bypass seluruh geofencing).
     *
     * @return array{is_outside: bool, distance: float, radius: int, radius_efektif: int}
     */
    public function checkOutsideRadius(
        float $userLat,
        float $userLng,
        LokasiKantor $office
    ): array {
        $distance = $this->geofencingService->calculateDistance(
            $userLat,
            $userLng,
            (float) $office->latitude,
            (float) $office->longitude
        );

        // Gunakan toleransi tetap dari server (bukan dari client).
        $radiusEfektif = $this->radiusEfektif($office);

        return [
            'is_outside' => $distance > $radiusEfektif,
            'distance' => $distance,
            'radius' => (int) $office->radius_meter,
            'radius_efektif' => $radiusEfektif,
        ];
    }

    /**
     * Mendeteksi indikasi manipulasi GPS (fake GPS / spoofing).
     *
     * Sebelumnya kolom `is_anomali` ada di database tetapi TIDAK PERNAH diisi
     * true, sehingga fitur deteksi tidak berfungsi sama sekali. Sekarang nilai
     * ini dihitung dari ciri-ciri yang tidak wajar:
     *  - akurasi GPS terlalu sempurna (<= 1 m) — perangkat nyata jarang sekali;
     *  - akurasi GPS sangat buruk (> 500 m) — lokasi tidak dapat dipercaya;
     *  - akurasi bernilai negatif / bukan angka wajar.
     *
     * Catatan: ini indikator untuk ditinjau admin, BUKAN dasar penolakan
     * otomatis, karena sensor perangkat bisa bervariasi.
     */
    public function deteksiAnomali(?float $akurasi): bool
    {
        if ($akurasi === null) {
            return false;
        }

        return $akurasi <= 1.0 || $akurasi > 500.0;
    }

    /**
     * Catat log percobaan absensi (berhasil/gagal).
     */
    public function logAttempt(
        int $userId,
        ?int $lokasiKantorId,
        string $metode,
        string $hasil,
        ?string $alasanGagal,
        ?float $lat,
        ?float $lng,
        ?float $akurasi,
        ?float $jarakM,
        Carbon $waktuServer,
        ?int $absensiId = null,
        bool $isAnomali = false
    ): PercobaanAbsensi {
        // is_anomali dihitung otomatis bila pemanggil tidak menentukannya.
        if (!$isAnomali) {
            $isAnomali = $this->deteksiAnomali($akurasi);
        }

        return PercobaanAbsensi::create([
            'user_id' => $userId,
            'lokasi_kantor_id' => $lokasiKantorId,
            'absensi_id' => $absensiId,
            'metode' => $metode,
            'hasil' => $hasil,
            'alasan_gagal' => $alasanGagal,
            'latitude' => $lat,
            'longitude' => $lng,
            'akurasi_meter' => $akurasi,
            'jarak_m' => $jarakM,
            'is_anomali' => $isAnomali,
            'waktu_server' => $waktuServer,
        ]);
    }
}
