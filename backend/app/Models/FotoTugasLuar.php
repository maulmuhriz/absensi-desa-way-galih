<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class FotoTugasLuar extends Model
{
    use HasFactory;

    protected $table = 'foto_tugas_luar';

    protected $fillable = [
        'absensi_id',
        'tipe_foto',
        'file_path',
    ];

    public function absensi(): BelongsTo
    {
        return $this->belongsTo(Absensi::class, 'absensi_id');
    }
}
