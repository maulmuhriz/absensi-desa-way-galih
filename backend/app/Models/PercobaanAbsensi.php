<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PercobaanAbsensi extends Model
{
    use HasFactory;

    protected $table = 'percobaan_absensi';

    protected $fillable = [
        'user_id',
        'lokasi_kantor_id',
        'absensi_id',
        'metode',
        'hasil',
        'alasan_gagal',
        'latitude',
        'longitude',
        'akurasi_meter',
        'jarak_m',
        'is_anomali',
        'waktu_server',
    ];

    protected function casts(): array
    {
        return [
            'latitude' => 'decimal:8',
            'longitude' => 'decimal:8',
            'akurasi_meter' => 'decimal:2',
            'jarak_m' => 'decimal:2',
            'is_anomali' => 'boolean',
            'waktu_server' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function lokasiKantor(): BelongsTo
    {
        return $this->belongsTo(LokasiKantor::class, 'lokasi_kantor_id');
    }

    public function absensi(): BelongsTo
    {
        return $this->belongsTo(Absensi::class, 'absensi_id');
    }
}
