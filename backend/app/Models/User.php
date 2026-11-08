<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    protected $fillable = [
        'name',
        'email',
        'google_id',
        'jabatan',
        'unit_kerja',
        'no_hp',
        'avatar',
        'status_akun',
        'password',
        'email_verified_at',
        'last_login_at',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'last_login_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    /**
     * Relasi Many-to-Many ke Role (Admin, Pegawai).
     */
    public function roles(): BelongsToMany
    {
        return $this->belongsToMany(Role::class, 'user_roles')->withTimestamps();
    }

    /**
     * Helper untuk cek role user.
     */
    public function hasRole(string|array $roles): bool
    {
        $roles = is_array($roles) ? $roles : [$roles];
        return $this->roles->pluck('nama')->intersect($roles)->isNotEmpty();
    }

    public function isAdmin(): bool
    {
        return $this->hasRole('Admin');
    }

    public function isPegawai(): bool
    {
        return $this->hasRole('Pegawai');
    }

    /**
     * Pengajuan izin/sakit/cuti yang diajukan oleh user ini.
     */
    public function pengajuan(): HasMany
    {
        return $this->hasMany(Pengajuan::class, 'user_id');
    }

    /**
     * Pengajuan yang diverifikasi/diproses oleh admin ini.
     */
    public function pengajuanDiproses(): HasMany
    {
        return $this->hasMany(Pengajuan::class, 'diproses_oleh');
    }

    /**
     * Relasi ke absensi user.
     */
    public function absensi(): HasMany
    {
        return $this->hasMany(Absensi::class, 'user_id');
    }

    /**
     * Relasi ke log audit yang dilakukan user.
     */
    public function auditLogs(): HasMany
    {
        return $this->hasMany(AuditLog::class, 'user_id');
    }
}
