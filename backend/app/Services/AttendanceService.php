<?php

namespace App\Services;

use App\Models\Absensi;
use App\Models\LokasiKantor;
use App\Models\PercobaanAbsensi;
use App\Models\User;
use Carbon\Carbon;

class AttendanceService
{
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
     * Mendapatkan data presensi user hari ini (jika sudah ada, apapun metodenya).
     * Memastikan aturan integritas: 1 pegawai hanya dapat presensi 1 kali per hari.
     */
    public function getTodayAttendance(int $userId, ?string $tanggal = null): ?Absensi
    {
        $date = $tanggal ?? Carbon::today()->toDateString();

        return Absensi::with('lokasiKantor')
            ->where('user_id', $userId)
            ->whereDate('tanggal', $date)
            ->first();
    }

    /**
     * Mengecek apakah user sudah melakukan absensi (apapun metodenya) hari ini.
     */
    public function hasAnyAttendanceToday(int $userId, ?string $tanggal = null): bool
    {
        $date = $tanggal ?? Carbon::today()->toDateString();

        return Absensi::where('user_id', $userId)
            ->whereDate('tanggal', $date)
            ->exists();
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
