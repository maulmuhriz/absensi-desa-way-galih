<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PengaturanDesa extends Model
{
    protected $table = 'pengaturan_desa';

    protected $fillable = [
        'kunci',
        'nilai',
        'label',
    ];

    /**
     * Ambil semua pengaturan sebagai array asosiatif kunci => nilai.
     *
     * @return array<string, string|null>
     */
    public static function semua(): array
    {
        return static::query()
            ->pluck('nilai', 'kunci')
            ->toArray();
    }

    /**
     * Ambil satu nilai pengaturan dengan nilai bawaan.
     */
    public static function ambil(string $kunci, ?string $default = null): ?string
    {
        $nilai = static::query()->where('kunci', $kunci)->value('nilai');

        return $nilai !== null && $nilai !== '' ? $nilai : $default;
    }

    /**
     * Simpan banyak pengaturan sekaligus.
     *
     * @param  array<string, string|null>  $data
     */
    public static function simpanBanyak(array $data): void
    {
        foreach ($data as $kunci => $nilai) {
            static::query()->updateOrCreate(
                ['kunci' => $kunci],
                ['nilai' => $nilai]
            );
        }
    }

    /**
     * Data pejabat penanda tangan untuk kop/tanda tangan dokumen PDF.
     *
     * @return array<string, string|null>
     */
    public static function pejabat(): array
    {
        $semua = static::semua();

        return [
            'desa_nama' => $semua['desa_nama'] ?? 'Desa Way Galih',
            'desa_kecamatan' => $semua['desa_kecamatan'] ?? 'Kecamatan Tanjung Bintang',
            'desa_kabupaten' => $semua['desa_kabupaten'] ?? 'Kabupaten Lampung Selatan',
            'kades_nama' => $semua['kades_nama'] ?? '',
            'kades_nipd' => $semua['kades_nipd'] ?? '',
            'kades_jabatan' => $semua['kades_jabatan'] ?? 'Kepala Desa Way Galih',
            'sekdes_nama' => $semua['sekdes_nama'] ?? '',
            'sekdes_nipd' => $semua['sekdes_nipd'] ?? '',
            'sekdes_jabatan' => $semua['sekdes_jabatan'] ?? 'Sekretaris Desa Way Galih',
        ];
    }
}
