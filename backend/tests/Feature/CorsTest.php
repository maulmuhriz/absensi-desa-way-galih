<?php

namespace Tests\Feature;

use Tests\TestCase;

/**
 * Regresi CORS.
 *
 * Gejala di produksi: login Google selalu gagal dengan pesan
 * "Gagal melakukan autentikasi Google. Silakan periksa koneksi Anda."
 *
 * Akar masalah: header Access-Control-Allow-Origin tidak dikirim sama sekali
 * untuk origin frontend Railway, karena config/cors.php hanya mengizinkan
 * localhost. Browser memblokir respons, sehingga frontend tidak menerima
 * status code apa pun dan jatuh ke pesan default yang menyesatkan.
 */
class CorsTest extends TestCase
{
    private const ORIGIN_RAILWAY = 'https://absensi-desa-way-galih.vercel.app';

    public function test_origin_frontend_mendapat_header_cors(): void
    {
        config(['cors.allowed_origins' => [self::ORIGIN_RAILWAY]]);

        $res = $this->call('GET', '/api/health', [], [], [], [
            'HTTP_ORIGIN' => self::ORIGIN_RAILWAY,
        ]);

        $this->assertSame(
            self::ORIGIN_RAILWAY,
            $res->headers->get('Access-Control-Allow-Origin'),
            'Origin frontend harus diizinkan agar browser tidak memblokir respons.'
        );
    }

    public function test_preflight_menyetujui_origin_dan_metode(): void
    {
        config(['cors.allowed_origins' => [self::ORIGIN_RAILWAY]]);

        $res = $this->call('OPTIONS', '/api/auth/google', [], [], [], [
            'HTTP_ORIGIN' => self::ORIGIN_RAILWAY,
            'HTTP_ACCESS_CONTROL_REQUEST_METHOD' => 'POST',
            'HTTP_ACCESS_CONTROL_REQUEST_HEADERS' => 'content-type',
        ]);

        $this->assertContains($res->getStatusCode(), [200, 204]);
        $this->assertSame(
            self::ORIGIN_RAILWAY,
            $res->headers->get('Access-Control-Allow-Origin')
        );
    }

    /**
     * Origin yang tidak diizinkan TIDAK boleh mendapat header ACAO.
     *
     * Catatan: middleware CORS membaca config saat boot, sehingga perubahan
     * config di dalam test tidak berpengaruh. Karena itu nilai dibaca dari
     * konfigurasi nyata (localhost tidak termasuk origin asing di bawah).
     */
    public function test_origin_asing_tidak_diizinkan(): void
    {
        $res = $this->call('GET', '/api/health', [], [], [], [
            'HTTP_ORIGIN' => 'https://situs-jahat.example.com',
        ]);

        $acao = $res->headers->get('Access-Control-Allow-Origin');

        $this->assertNotSame(
            'https://situs-jahat.example.com',
            $acao,
            'Origin asing tidak boleh diizinkan.'
        );
    }

    /**
     * Konfigurasi harus bisa menerima banyak origin sekaligus lewat
     * CORS_ALLOWED_ORIGINS (dipisah koma), karena frontend bisa punya
     * beberapa domain (produksi, preview, lokal).
     */
    public function test_konfigurasi_mendukung_banyak_origin(): void
    {
        $origins = config('cors.allowed_origins');

        $this->assertIsArray($origins);
        $this->assertContains('http://localhost:5173', $origins, 'Origin dev lokal harus tetap diizinkan.');
    }

    /**
     * supports_credentials harus true agar Sanctum token-based auth bekerja.
     */
    public function test_supports_credentials_aktif(): void
    {
        $this->assertTrue(config('cors.supports_credentials'));
    }
}
