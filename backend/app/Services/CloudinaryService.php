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
     * Unggah berkas ke Cloudinary. Jika belum dikonfigurasi, otomatis fallback ke local storage.
     *
     * PENTING soal Railway: disk lokal bersifat EPHEMERAL (hilang saat container
     * restart/redeploy). Karena itu hasil fallback ditandai `is_ephemeral = true`
     * agar pemanggil bisa memperingatkan operator bahwa berkas tidak persisten.
     *
     * @return array{path: string, url: string, local_path: ?string, is_cloudinary: bool, is_ephemeral: bool, ok: bool}
     */
    public static function upload(UploadedFile $file, string $folder = 'absensi_desa'): array
    {
        // Simpan salinan lokal disk public sebagai backup reliabel
        $localPath = null;
        $localError = null;
        try {
            $localPath = $file->store($folder, 'public');
        } catch (\Throwable $e) {
            $localError = $e->getMessage();
            Log::warning('Gagal menyimpan salinan lokal: ' . $e->getMessage());
        }

        if (self::isConfigured()) {
            try {
                $client = self::getClient();
                $result = $client->uploadApi()->upload($file->getRealPath(), [
                    'folder' => $folder,
                    'resource_type' => 'auto',
                ]);

                $secureUrl = $result['secure_url'] ?? $result['url'];

                return [
                    'path' => $secureUrl,
                    'url'  => $secureUrl,
                    'local_path' => $localPath,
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
