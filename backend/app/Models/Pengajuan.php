<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Pengajuan extends Model
{
    use HasFactory;

    protected $table = 'pengajuan';

    protected $fillable = [
        'user_id',
        'jenis', // izin, sakit, cuti
        'tanggal_mulai',
        'tanggal_selesai',
        'keterangan',
        'lampiran_path',
        'lampiran_nama',
        'status', // menunggu, disetujui, ditolak
        'diproses_oleh',
        'waktu_keputusan',
        'catatan_keputusan',
    ];

    protected function casts(): array
    {
        return [
            'tanggal_mulai' => 'date:Y-m-d',
            'tanggal_selesai' => 'date:Y-m-d',
            'waktu_keputusan' => 'datetime',
        ];
    }

    /**
     * Pegawai yang mengajukan.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    /**
     * Admin yang menyetujui / menolak pengajuan.
     */
    public function diprosesOleh(): BelongsTo
    {
        return $this->belongsTo(User::class, 'diproses_oleh');
    }
}
