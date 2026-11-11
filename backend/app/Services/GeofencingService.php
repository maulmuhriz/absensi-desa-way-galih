<?php

namespace App\Services;

class GeofencingService
{
    /**
     * Radius bumi rata-rata geodesik IUGG (WGS-84 Mean Earth Radius) dalam satuan meter.
     */
    private const EARTH_RADIUS_METERS = 6371008.8;

    /**
     * Menghitung jarak antara dua koordinat GPS (latitude & longitude) menggunakan Formula Haversine.
     *
     * @param float $lat1 Latitude titik pertama
     * @param float $lon1 Longitude titik pertama
     * @param float $lat2 Latitude titik kedua
     * @param float $lon2 Longitude titik kedua
     * @return float Jarak dalam meter (dibulatkan ke 2 desimal)
     */
    public function calculateDistance(float $lat1, float $lon1, float $lat2, float $lon2): float
    {
        $latDistance = deg2rad($lat2 - $lat1);
        $lonDistance = deg2rad($lon2 - $lon1);

        $a = sin($latDistance / 2) * sin($latDistance / 2)
            + cos(deg2rad($lat1)) * cos(deg2rad($lat2))
            * sin($lonDistance / 2) * sin($lonDistance / 2);

        $c = 2 * atan2(sqrt($a), sqrt(1 - $a));

        $distance = self::EARTH_RADIUS_METERS * $c;

        return round($distance, 2);
    }

    /**
     * Mengecek apakah koordinat pengguna berada dalam radius kantor dengan toleransi.
     *
     * @param float $userLat
     * @param float $userLon
     * @param float $officeLat
     * @param float $officeLon
     * @param int $radiusMeters
     * @return array{is_inside: bool, distance: float}
     */
    public function checkInsideRadius(
        float $userLat,
        float $userLon,
        float $officeLat,
        float $officeLon,
        int $radiusMeters
    ): array {
        $distance = $this->calculateDistance($userLat, $userLon, $officeLat, $officeLon);

        return [
            'is_inside' => $distance <= $radiusMeters,
            'distance' => $distance,
        ];
    }
}
