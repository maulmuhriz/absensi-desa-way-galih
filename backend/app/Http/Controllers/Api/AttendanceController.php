<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Attendance\ScanQrRequest;
use App\Models\Absensi;
use App\Services\AttendanceService;
use App\Services\GeofencingService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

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

        // 2. Cek apakah sudah pernah presensi QR hari ini
        if ($this->attendanceService->hasAttendedToday($user->id, 'qr', $today)) {
            $this->attendanceService->logAttempt(
                userId: $user->id,
                lokasiKantorId: $office->id,
                metode: 'qr',
                hasil: 'gagal',
                alasanGagal: 'Sudah melakukan presensi QR hari ini.',
                lat: $lat,
                lng: $lng,
                akurasi: $akurasi,
                jarakM: null,
                waktuServer: $now
            );

            return response()->json([
                'success' => false,
                'message' => 'Anda sudah melakukan presensi QR hari ini.',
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
        $geoCheck = $this->geofencingService->checkInsideRadius(
            $lat,
            $lng,
            (float) $office->latitude,
            (float) $office->longitude,
            (int) $office->radius_meter
        );

        $jarakM = $geoCheck['distance'];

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
                'message' => "Posisi Anda berada di luar radius kantor ({$jarakM} meter dari kantor, batas maksimal {$office->radius_meter} meter).",
                'data' => [
                    'jarak_m' => $jarakM,
                    'radius_maks_m' => $office->radius_meter,
                ],
            ], 422);
        }

        // 5. Tentukan status kehadiran (hadir vs terlambat)
        $status = $this->attendanceService->determineAttendanceStatus($now, $office);

        // 6. Simpan transaksi absensi & percobaan berhasil
        return DB::transaction(function () use ($user, $office, $today, $status, $now, $lat, $lng, $akurasi, $jarakM) {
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
                'deskripsi' => $status === 'terlambat' ? 'Presensi terlambat' : 'Presensi tepat waktu',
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
                    'waktu' => $absensi->waktu_server->format('H:i:s'),
                    'metode' => $absensi->metode,
                    'jarak_ke_kantor_m' => $absensi->jarak_ke_kantor_m,
                    'kantor' => $office->nama,
                ],
            ], 201);
        });
    }
}
