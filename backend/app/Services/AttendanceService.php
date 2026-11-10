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
     * Menentukan status kehadiran (hadir / terlambat) berdasarkan jam_masuk & toleransi.
     */
    public function determineAttendanceStatus(Carbon $time, LokasiKantor $office): string
    {
        $jamMasuk = Carbon::parse($time->format('Y-m-d') . ' ' . $office->jam_masuk);
        $batasToleransi = (clone $jamMasuk)->addMinutes($office->toleransi_terlambat_menit);

        if ($time->greaterThan($batasToleransi)) {
            return 'terlambat';
        }

        return 'hadir';
    }

    /**
     * Mengecek apakah user sudah melakukan absensi untuk metode tertentu hari ini.
     */
    public function hasAttendedToday(int $userId, string $metode, ?string $tanggal = null): bool
    {
        $date = $tanggal ?? Carbon::today()->toDateString();

        return Absensi::where('user_id', $userId)
            ->where('tanggal', $date)
            ->where('metode', $metode)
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
