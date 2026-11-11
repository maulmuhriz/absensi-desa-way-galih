<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\LokasiKantor;
use App\Services\AttendanceService;
use Illuminate\Http\JsonResponse;

class OfficeController extends Controller
{
    public function __construct(
        protected AttendanceService $attendanceService
    ) {}

    /**
     * Mengambil data koordinat & radius kantor aktif untuk panduan peta di frontend.
     * Endpoint: GET /api/office/active
     */
    public function active(): JsonResponse
    {
        $office = $this->attendanceService->getActiveOffice();

        if (!$office) {
            return response()->json([
                'success' => false,
                'message' => 'Data lokasi kantor aktif belum dikonfigurasi.',
            ], 404);
        }

        return response()->json([
            'success' => true,
            'data' => [
                'id' => $office->id,
                'nama' => $office->nama,
                'latitude' => (float) $office->latitude,
                'longitude' => (float) $office->longitude,
                'radius_meter' => (int) $office->radius_meter,
                'jam_masuk' => $office->jam_masuk,
                'jam_pulang' => $office->jam_pulang,
                'toleransi_terlambat_menit' => (int) $office->toleransi_terlambat_menit,
                'qr_code_value' => $office->qr_code_value,
                'updated_at' => $office->updated_at?->toIso8601String(),
            ],
        ])->header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
          ->header('Pragma', 'no-cache')
          ->header('Expires', '0');
    }
}
