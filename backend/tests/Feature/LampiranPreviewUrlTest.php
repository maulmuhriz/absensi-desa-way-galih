<?php

namespace Tests\Feature;

use App\Services\CloudinaryService;
use Tests\TestCase;

/**
 * Regresi untuk pratinjau lampiran yang gagal tampil ("Pratinjau Berkas" rusak).
 *
 * Akar masalah:
 *  - getPreviewUrl() untuk PDF mengembalikan signed URL yang benar (inline,
 *    application/pdf), TETAPI frontend mengubahnya menjadi gambar dengan trik
 *    ".pdf" -> ".jpg". Cloudinary menjawab 404 untuk URL itu, sehingga elemen
 *    <img> menampilkan ikon rusak.
 *  - Saat Cloudinary tidak terkonfigurasi, URL mentah diteruskan; URL mentah
 *    PDF Cloudinary menjawab 401 (ACL), juga tidak bisa dipratinjau.
 *
 * Test ini mengunci kontrak URL agar frontend tahu mana yang dipakai untuk
 * pratinjau (inline) dan mana untuk unduh (attachment).
 */
class LampiranPreviewUrlTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        // Konfigurasi Cloudinary palsu (tanpa jaringan) agar isConfigured() true.
        config([
            'services.cloudinary.url' => 'cloudinary://123456789012345:rahasia@contohcloud',
            'services.cloudinary.cloud_name' => null,
            'services.cloudinary.api_key' => null,
            'services.cloudinary.api_secret' => null,
        ]);
    }

    public function test_pdf_cloudinary_pratinjau_memakai_url_inline(): void
    {
        $url = 'https://res.cloudinary.com/contohcloud/image/upload/v1712345678/lampiran_pengajuan/surat.pdf';

        $preview = CloudinaryService::getPreviewUrl($url);

        $this->assertStringContainsString('api.cloudinary.com', $preview, 'Pratinjau PDF harus memakai URL bertanda tangan.');
        $this->assertStringContainsString('format=pdf', $preview);
        $this->assertStringNotContainsString(
            'attachment',
            $preview,
            'URL pratinjau TIDAK boleh memaksa unduh (attachment), karena harus bisa dirender inline.'
        );
    }

    public function test_pdf_cloudinary_unduh_memakai_attachment(): void
    {
        $url = 'https://res.cloudinary.com/contohcloud/image/upload/v1712345678/lampiran_pengajuan/surat.pdf';

        $download = CloudinaryService::getSignedDownloadUrl($url, true);

        $this->assertStringContainsString('attachment', $download, 'URL unduh harus memaksa attachment.');
    }

    public function test_pratinjau_tidak_pernah_mengubah_pdf_menjadi_jpg(): void
    {
        $url = 'https://res.cloudinary.com/contohcloud/image/upload/v1712345678/lampiran_pengajuan/surat.pdf';

        $preview = CloudinaryService::getPreviewUrl($url);

        // Trik lama ".pdf" -> ".jpg" menghasilkan 404 di Cloudinary.
        $this->assertStringNotContainsString('.pdf.jpg', $preview);
        $this->assertFalse(
            str_ends_with($preview, '.jpg'),
            'Pratinjau PDF tidak boleh berupa URL gambar .jpg.'
        );
    }

    public function test_gambar_cloudinary_diteruskan_apa_adanya(): void
    {
        $url = 'https://res.cloudinary.com/contohcloud/image/upload/v1712345678/lampiran_pengajuan/foto.jpg';

        $this->assertSame($url, CloudinaryService::getPreviewUrl($url));
    }

    public function test_url_non_cloudinary_diteruskan_apa_adanya(): void
    {
        $url = 'https://absensi-desa-way-galih-production.up.railway.app/storage/lampiran/surat.pdf';

        $this->assertSame($url, CloudinaryService::getPreviewUrl($url));
        $this->assertSame($url, CloudinaryService::getSignedDownloadUrl($url, true));
    }
}
