<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     * Memperbarui titik koordinat resmi Balai Desa Way Galih ke posisi satelit presisi:
     * Latitude: -5.35905000, Longitude: 105.30013700 dengan radius geofence aman 150 meter.
     */
    public function up(): void
    {
        DB::table('lokasi_kantor')
            ->where('is_active', true)
            ->update([
                'latitude' => -5.35905000,
                'longitude' => 105.30013700,
                'radius_meter' => 150,
                'updated_at' => now(),
            ]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::table('lokasi_kantor')
            ->where('is_active', true)
            ->update([
                'latitude' => -5.37210200,
                'longitude' => 105.32891100,
                'radius_meter' => 50,
                'updated_at' => now(),
            ]);
    }
};
