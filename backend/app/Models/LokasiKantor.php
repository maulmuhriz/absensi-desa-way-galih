<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class LokasiKantor extends Model
{
    use HasFactory;

    protected $table = 'lokasi_kantor';

    protected $fillable = [
        'nama',
        'latitude',
        'longitude',
        'radius_meter',
        'qr_code_value',
        'jam_masuk',
        'jam_pulang',
        'toleransi_terlambat_menit',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'latitude' => 'decimal:8',
            'longitude' => 'decimal:8',
            'radius_meter' => 'integer',
            'toleransi_terlambat_menit' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    public function absensi(): HasMany
    {
        return $this->hasMany(Absensi::class, 'lokasi_kantor_id');
    }

    public function percobaanAbsensi(): HasMany
    {
        return $this->hasMany(PercobaanAbsensi::class, 'lokasi_kantor_id');
    }
}
