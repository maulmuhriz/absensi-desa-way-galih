<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Absensi extends Model
{
    use HasFactory;

    protected $table = 'absensi';

    protected $fillable = [
        'user_id',
        'lokasi_kantor_id',
        'tanggal',
        'metode', // qr, tugas_luar, manual
        'status', // hadir, terlambat, tidak_hadir, tugas_luar
        'status_verifikasi', // disetujui, ditolak (default disetujui)
        'alasan_penolakan',
        'diverifikasi_oleh',
        'waktu_verifikasi',
        'waktu_server',
        'latitude',
        'longitude',
        'akurasi_meter',
        'jarak_ke_kantor_m',
        'deskripsi',
        'is_manual',
        'diinput_oleh',
        'alasan_manual',
    ];

    protected function casts(): array
    {
        return [
            'tanggal' => 'date',
            'waktu_server' => 'datetime',
            'waktu_verifikasi' => 'datetime',
            'is_manual' => 'boolean',
            'latitude' => 'decimal:8',
            'longitude' => 'decimal:8',
            'jarak_ke_kantor_m' => 'decimal:2',
            'akurasi_meter' => 'decimal:2',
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

    public function fotoTugasLuar(): HasMany
    {
        return $this->hasMany(FotoTugasLuar::class, 'absensi_id');
    }

    public function percobaanAbsensi(): HasMany
    {
        return $this->hasMany(PercobaanAbsensi::class, 'absensi_id');
    }

    public function diinputOleh(): BelongsTo
    {
        return $this->belongsTo(User::class, 'diinput_oleh');
    }

    public function diverifikasiOleh(): BelongsTo
    {
        return $this->belongsTo(User::class, 'diverifikasi_oleh');
    }
}
