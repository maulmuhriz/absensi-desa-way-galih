<?php

namespace App\Services;

use Cloudinary\Cloudinary;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;

class CloudinaryService
{
    /**
     * Mengecek apakah konfigurasi Cloudinary tersedia.
     *
     * PENTING: selalu baca lewat config(), jangan env(). Setelah
     * `php artisan config:cache` dijalankan (standar deploy produksi),
     * semua env() di luar folder config/ akan bernilai null sehingga
     * Cloudinary akan selalu dianggap "tidak terkonfigurasi" dan sistem
     * diam-diam jatuh ke local disk (yang bersifat ephemeral di Railway).
     */
    public static function isConfigured(): bool
    {
        if (!empty(config('services.cloudinary.url'))) {
            return true;
        }

        return !empty(config('services.cloudinary.cloud_name'))
            && !empty(config('services.cloudinary.api_key'))
            && !empty(config('services.cloudinary.api_secret'));
    }

    /**
     * Mengambil instance Cloudinary client
     */
    public static function getClient(): ?Cloudinary
    {
        if (!self::isConfigured()) {
            return null;
        }

        $url = config('services.cloudinary.url');
        if (!empty($url)) {
            return new Cloudinary($url);
        }

        return new Cloudinary([
            'cloud' => [
                'cloud_name' => config('services.cloudinary.cloud_name'),
                'api_key'    => config('services.cloudinary.api_key'),
                'api_secret' => config('services.cloudinary.api_secret'),
            ],
            'url' => [
                'secure' => true,
            ],
        ]);
    }

    /**
     * Mengubah nama menjadi slug aman untuk nama berkas.
     *
     * "Budi Santoso, S.Kom." -> "budi-santoso-s-kom"
     *
     * Dipakai agar nama berkas lampiran deskriptif dan tidak mengandung
     * spasi/koma/titik yang menyulitkan saat diunduh.
     */
    public static function slugNamaBerkas(?string $teks): string
    {
        if ($teks === null || $teks === '') {
            return '';
        }

        // Transliterasi karakter beraksen, lalu buang selain huruf/angka.
        $ascii = @iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $teks);
        if ($ascii === false) {
            $ascii = $teks;
        }

        $slug = strtolower($ascii);
        $slug = preg_replace('/[^a-z0-9]+/', '-', $slug);
        $slug = trim((string) $slug, '-');

        return $slug;
    }

    /**
     * Mengambil ekstensi berkas yang aman (huruf kecil, tanpa titik).
     * Jika tidak ada / tidak masuk akal, kembalikan 'bin'.
     */
    public static function ekstensiAman(UploadedFile $file): string
    {
        $ext = strtolower((string) $file->getClientOriginalExtension());
        $ext = preg_replace('/[^a-z0-9]/', '', $ext);

        if ($ext === '') {
            return 'bin';
        }

        // Normalkan alias ekstensi agar nama berkas konsisten.
        return match ($ext) {
            'jpeg' => 'jpg',
            'tif' => 'tiff',
            default => $ext,
        };
    }

    /**
     * Menyusun nama berkas lampiran yang deskriptif & deterministik.
     *
     * Pola: <jenis>_<nama-pegawai>_<tanggal>.<ext>
     * Contoh: "izin_budi-santoso-s-kom_2026-11-24.jpg"
     *
     * Sebelumnya Cloudinary dibiarkan membuat public_id sendiri sehingga nama
     * berkas menjadi acak (mis. "nvntxuptdzhe6uysm...") dan tidak informatif.
     */
    public static function namaBerkasLampiran(
        string $jenis,
        ?string $namaPegawai,
        ?string $tanggal,
        UploadedFile $file
    ): string {
        $jenisSlug = self::slugNamaBerkas($jenis) ?: 'lampiran';
        $namaSlug = self::slugNamaBerkas($namaPegawai) ?: 'pegawai';

        $tanggalSlug = '';
        if ($tanggal) {
            try {
                $tanggalSlug = \Carbon\Carbon::parse($tanggal)->format('Y-m-d');
            } catch (\Throwable $e) {
                $tanggalSlug = self::slugNamaBerkas($tanggal);
            }
        }

        $bagian = array_filter([$jenisSlug, $namaSlug, $tanggalSlug], fn($v) => $v !== '');
        $ext = self::ekstensiAman($file);

        return implode('_', $bagian) . '.' . $ext;
    }

    /**
     * Unggah berkas ke Cloudinary. Jika belum dikonfigurasi, otomatis fallback ke local storage.
     *
     * PENTING soal Railway: disk lokal bersifat EPHEMERAL (hilang saat container
     * restart/redeploy). Karena itu hasil fallback ditandai `is_ephemeral = true`
     * agar pemanggil bisa memperingatkan operator bahwa berkas tidak persisten.
     *
     * @return array{path: string, url: string, local_path: ?string, is_cloudinary: bool, is_ephemeral: bool, ok: bool}
     */
    public static function upload(UploadedFile $file, string $folder = 'absensi_desa', ?string $namaBerkas = null): array
    {
        // Simpan salinan lokal disk public sebagai backup reliabel.
        // Nama berkas dibuat deskriptif agar mudah dikenali operator.
        $localPath = null;
        $localError = null;
        try {
            $localPath = $namaBerkas
                ? $file->storeAs($folder, $namaBerkas, 'public')
                : $file->store($folder, 'public');
        } catch (\Throwable $e) {
            $localError = $e->getMessage();
            Log::warning('Gagal menyimpan salinan lokal: ' . $e->getMessage());
        }

        if (self::isConfigured()) {
            try {
                $client = self::getClient();

                $options = [
                    'folder' => $folder,
                    'resource_type' => 'auto',
                ];

                // public_id eksplisit -> nama berkas tidak lagi acak.
                // Tanpa ini Cloudinary membuat id acak seperti "nvntxuptdzhe6uysm".
                if ($namaBerkas) {
                    $tanpaEkstensi = preg_replace('/\.[a-z0-9]+$/i', '', $namaBerkas);
                    $options['public_id'] = $tanpaEkstensi;
                    $options['use_filename'] = true;
                    $options['unique_filename'] = false;
                    $options['overwrite'] = false;
                }

                $result = $client->uploadApi()->upload($file->getRealPath(), $options);

                $secureUrl = $result['secure_url'] ?? $result['url'];

                return [
                    'path' => $secureUrl,
                    'url'  => $secureUrl,
                    'local_path' => $localPath,
                    'nama_berkas' => $namaBerkas,
                    'is_cloudinary' => true,
                    'is_ephemeral' => false,
                    'ok' => true,
                ];
            } catch (\Throwable $e) {
                Log::error('Cloudinary upload error, falling back to local storage: ' . $e->getMessage());
            }
        }

        // Fallback ke penyimpanan lokal disk public
        $url = $localPath ? Storage::disk('public')->url($localPath) : '';

        return [
            'path' => $localPath ?? '',
            'url'  => $url,
            'local_path' => $localPath,
            'nama_berkas' => $localPath ? basename($localPath) : null,
            'is_cloudinary' => false,
            // Tanpa Cloudinary, berkas hanya ada di disk lokal yang ephemeral.
            'is_ephemeral' => true,
            // ok = false berarti TIDAK ada berkas yang benar-benar tersimpan.
            'ok' => !empty($localPath),
            'error' => $localError,
        ];
    }

    /**
     * Ekstrak public_id dan format dari URL Cloudinary
     */
    public static function extractPublicIdAndFormat(string $url): ?array
    {
        if (preg_match('#/upload/(?:v\d+/)?(.+?)\.([a-zA-Z0-9]+)(?:\?.*)?$#', $url, $matches)) {
            return [
                'public_id' => $matches[1],
                'format'    => strtolower($matches[2]),
            ];
        }
        return null;
    }

    /**
     * Dapatkan URL unduh/akses terautentikasi (signed) untuk melewati proteksi ACL PDF Cloudinary
     */
    public static function getSignedDownloadUrl(string $url, bool $attachment = false): string
    {
        if (!self::isConfigured() || !str_contains($url, 'res.cloudinary.com')) {
            return $url;
        }

        $parsed = self::extractPublicIdAndFormat($url);
        if (!$parsed) {
            return $url;
        }

        try {
            $client = self::getClient();
            $options = [
                'type' => 'upload',
            ];
            if ($attachment) {
                $options['attachment'] = true;
            }

            return $client->uploadApi()->privateDownloadUrl(
                $parsed['public_id'],
                $parsed['format'],
                $options
            );
        } catch (\Throwable $e) {
            Log::error('Failed to generate Cloudinary signed download url: ' . $e->getMessage());
            return $url;
        }
    }

    /**
     * Dapatkan URL pratinjau. Untuk berkas PDF Cloudinary, kembalikan versi render gambar .jpg jika dibutuhkan
     */
    public static function getPreviewUrl(string $url): string
    {
        if (!self::isConfigured() || !str_contains($url, 'res.cloudinary.com')) {
            return $url;
        }

        $parsed = self::extractPublicIdAndFormat($url);
        if ($parsed && $parsed['format'] === 'pdf') {
            // Hasilkan signed view url
            return self::getSignedDownloadUrl($url, false);
        }

        return $url;
    }
}
