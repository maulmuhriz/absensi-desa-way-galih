<?php

namespace App\Services;

use Cloudinary\Cloudinary;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;

class CloudinaryService
{
    /**
     * Mengecek apakah konfigurasi Cloudinary tersedia di .env
     */
    public static function isConfigured(): bool
    {
        return !empty(env('CLOUDINARY_URL')) ||
            (!empty(env('CLOUDINARY_CLOUD_NAME')) && !empty(env('CLOUDINARY_API_KEY')) && !empty(env('CLOUDINARY_API_SECRET')));
    }

    /**
     * Mengambil instance Cloudinary client
     */
    public static function getClient(): ?Cloudinary
    {
        if (!self::isConfigured()) {
            return null;
        }

        if (!empty(env('CLOUDINARY_URL'))) {
            return new Cloudinary(env('CLOUDINARY_URL'));
        }

        return new Cloudinary([
            'cloud' => [
                'cloud_name' => env('CLOUDINARY_CLOUD_NAME'),
                'api_key'    => env('CLOUDINARY_API_KEY'),
                'api_secret' => env('CLOUDINARY_API_SECRET'),
            ],
            'url' => [
                'secure' => true,
            ],
        ]);
    }

    /**
     * Unggah berkas ke Cloudinary. Jika belum dikonfigurasi, otomatis fallback ke local storage.
     *
     * @return array{path: string, url: string, is_cloudinary: bool}
     */
    public static function upload(UploadedFile $file, string $folder = 'absensi_desa'): array
    {
        // Simpan salinan lokal disk public sebagai backup reliabel
        $localPath = null;
        try {
            $localPath = $file->store($folder, 'public');
        } catch (\Throwable $e) {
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
