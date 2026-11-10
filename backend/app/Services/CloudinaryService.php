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
                    'is_cloudinary' => true,
                ];
            } catch (\Throwable $e) {
                Log::error('Cloudinary upload error, falling back to local storage: ' . $e->getMessage());
            }
        }

        // Fallback ke penyimpanan lokal disk public
        $localPath = $file->store($folder, 'public');
        $url = Storage::disk('public')->url($localPath);

        return [
            'path' => $localPath,
            'url'  => $url,
            'is_cloudinary' => false,
        ];
    }
}
