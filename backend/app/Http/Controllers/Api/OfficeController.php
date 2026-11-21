<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\LokasiKantor;
use App\Services\AttendanceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class OfficeController extends Controller
{
    public function __construct(
        protected AttendanceService $attendanceService
    ) {}

    /**
     * Mengambil data koordinat & radius kantor aktif untuk panduan peta di frontend.
     * Endpoint: GET /api/office/active
     *
     * CATATAN KEAMANAN: qr_code_value adalah rahasia kantor. Nilai ini HANYA
     * dikirim ke Admin (untuk mencetak/menampilkan QR). Sebelumnya nilai ini
     * ikut terkirim ke semua pegawai dan di-cache di localStorage, sehingga
     * siapa pun bisa memanggil /attendance/scan-qr tanpa memindai QR fisik.
     */
    public function active(Request $request): JsonResponse
    {
        $office = $this->attendanceService->getActiveOffice();

        if (!$office) {
            return response()->json([
                'success' => false,
                'message' => 'Data lokasi kantor aktif belum dikonfigurasi.',
            ], 404);
        }

        $data = [
            'id' => $office->id,
            'nama' => $office->nama,
            'latitude' => (float) $office->latitude,
            'longitude' => (float) $office->longitude,
            'radius_meter' => (int) $office->radius_meter,
            // Radius efektif = radius + buffer server. Frontend WAJIB memakai nilai
            // ini untuk menilai "dalam/luar radius", bukan menghitung ulang sendiri,
            // agar keputusan di layar selalu sama dengan keputusan server.
            'radius_efektif_m' => $this->attendanceService->radiusEfektif($office),
            'buffer_meter' => AttendanceService::MAX_GPS_BUFFER_METERS,
            'jam_masuk' => $office->jam_masuk,
            'jam_pulang' => $office->jam_pulang,
            'toleransi_terlambat_menit' => (int) $office->toleransi_terlambat_menit,
            'updated_at' => $office->updated_at?->toIso8601String(),
        ];

        // Hanya Admin yang boleh melihat nilai QR Code kantor.
        if ($request->user()?->isAdmin()) {
            $data['qr_code_value'] = $office->qr_code_value;
        }

        return response()->json([
            'success' => true,
            'data' => $data,
        ])->header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
          ->header('Pragma', 'no-cache')
          ->header('Expires', '0');
    }
}
