<?php

namespace Tests\Feature;

use Tests\TestCase;

/**
 * Menguji bahwa pola origin platform hosting benar-benar menghasilkan
 * header Access-Control-Allow-Origin (bukan hanya terdaftar di config).
 *
 * Ini menutup celah test sebelumnya yang mengubah config saat runtime
 * (tidak berpengaruh karena middleware CORS membaca config saat boot).
 */
class CorsPatternTest extends TestCase
{
    public function test_origin_railway_mendapat_header_acao(): void
    {
        $origin = 'https://absensi-desa-way-galih-production.up.railway.app';

        $res = $this->call('GET', '/api/health', [], [], [], [
            'HTTP_ORIGIN' => $origin,
        ]);

        $this->assertSame(
            $origin,
            $res->headers->get('Access-Control-Allow-Origin'),
            'Origin *.up.railway.app harus diizinkan lewat allowed_origins_patterns.'
        );
    }

    public function test_origin_vercel_mendapat_header_acao(): void
    {
        $origin = 'https://absensi-desa-way-galih.vercel.app';

        $res = $this->call('GET', '/api/health', [], [], [], [
            'HTTP_ORIGIN' => $origin,
        ]);

        $this->assertSame($origin, $res->headers->get('Access-Control-Allow-Origin'));
    }

    public function test_origin_netlify_mendapat_header_acao(): void
    {
        $origin = 'https://absensi-desa.netlify.app';

        $res = $this->call('GET', '/api/health', [], [], [], [
            'HTTP_ORIGIN' => $origin,
        ]);

        $this->assertSame($origin, $res->headers->get('Access-Control-Allow-Origin'));
    }

    public function test_origin_asing_tetap_ditolak(): void
    {
        $res = $this->call('GET', '/api/health', [], [], [], [
            'HTTP_ORIGIN' => 'https://situs-jahat.example.com',
        ]);

        $this->assertNotSame(
            'https://situs-jahat.example.com',
            $res->headers->get('Access-Control-Allow-Origin'),
            'Pola hanya boleh mengizinkan domain platform yang dipakai.'
        );
    }

    public function test_preflight_auth_dari_origin_railway(): void
    {
        $origin = 'https://absensi-desa-way-galih-production.up.railway.app';

        $res = $this->call('OPTIONS', '/api/auth/google', [], [], [], [
            'HTTP_ORIGIN' => $origin,
            'HTTP_ACCESS_CONTROL_REQUEST_METHOD' => 'POST',
            'HTTP_ACCESS_CONTROL_REQUEST_HEADERS' => 'content-type,authorization',
        ]);

        $this->assertContains($res->getStatusCode(), [200, 204]);
        $this->assertSame($origin, $res->headers->get('Access-Control-Allow-Origin'));
    }
}
