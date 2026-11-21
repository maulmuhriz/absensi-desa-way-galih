<?php

namespace Tests\Feature;

use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

/**
 * Regresi pemetaan status login Google.
 *
 * Bug yang diperbaiki: status 401 (token Google tidak valid) tidak dipetakan
 * di frontend, sehingga modal menampilkan judul "Akun Dinonaktifkan" dengan
 * pesan generik "periksa koneksi Anda" — menyesatkan dan menyulitkan diagnosa.
 */
class LoginGoogleStatusTest extends TestCase
{
    use RefreshDatabase;

    protected User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $roleAdmin = Role::firstOrCreate(['nama' => 'Admin']);
        Role::firstOrCreate(['nama' => 'Pegawai']);

        $this->admin = User::where('email', 'admindesawaygalih@gmail.com')->first();

        if (!$this->admin) {
            $this->admin = User::factory()->create([
                'email' => 'admindesawaygalih@gmail.com',
                'status_akun' => 'Aktif',
            ]);
        } else {
            $this->admin->update(['status_akun' => 'Aktif']);
        }

        if (!$this->admin->roles->contains('nama', 'Admin')) {
            $this->admin->roles()->attach($roleAdmin);
        }
    }

    public function test_token_google_tidak_valid_menghasilkan_401(): void
    {
        Http::fake([
            'oauth2.googleapis.com/*' => Http::response(['error' => 'invalid_token'], 400),
        ]);

        $res = $this->postJson('/api/auth/google', ['credential' => 'token-palsu']);

        $res->assertStatus(401);
        $this->assertStringContainsString('tidak valid', strtolower($res->json('message')));
        $this->assertNull($res->json('token'), 'Tidak boleh ada token saat verifikasi gagal.');
    }

    public function test_email_tidak_terdaftar_menghasilkan_403(): void
    {
        Http::fake([
            'oauth2.googleapis.com/*' => Http::response([
                'email' => 'orang-asing@gmail.com',
                'sub' => 'g-1',
            ], 200),
        ]);

        $res = $this->postJson('/api/auth/google', ['credential' => 'ok']);

        $res->assertStatus(403);
        $this->assertNull($res->json('token'));
    }

    public function test_akun_nonaktif_menghasilkan_423(): void
    {
        $this->admin->update(['status_akun' => 'Nonaktif']);

        Http::fake([
            'oauth2.googleapis.com/*' => Http::response([
                'email' => $this->admin->email,
                'sub' => 'g-1',
            ], 200),
        ]);

        $res = $this->postJson('/api/auth/google', ['credential' => 'ok']);

        $res->assertStatus(423);
        $this->assertNull($res->json('token'));
    }

    public function test_respons_tanpa_email_menghasilkan_422(): void
    {
        Http::fake([
            'oauth2.googleapis.com/*' => Http::response(['sub' => 'g-1'], 200),
        ]);

        $res = $this->postJson('/api/auth/google', ['credential' => 'ok']);

        $res->assertStatus(422);
        $this->assertNull($res->json('token'));
    }

    public function test_google_tidak_dapat_dihubungi_menghasilkan_503(): void
    {
        Http::fake([
            'oauth2.googleapis.com/*' => fn () => throw new ConnectionException('timeout'),
        ]);

        $res = $this->postJson('/api/auth/google', ['credential' => 'ok']);

        $res->assertStatus(503);
        $this->assertStringNotContainsString('cURL', (string) $res->json('message'));
    }

    public function test_login_berhasil_untuk_admin_terdaftar(): void
    {
        Http::fake([
            'oauth2.googleapis.com/*' => Http::response([
                'email' => $this->admin->email,
                'sub' => 'google-123',
                'picture' => 'https://contoh/avatar.png',
            ], 200),
        ]);

        $res = $this->postJson('/api/auth/google', ['credential' => 'token-valid']);

        $res->assertStatus(200);
        $this->assertNotEmpty($res->json('token'));
        $this->assertSame($this->admin->email, $res->json('user.email'));
        $this->assertContains('Admin', $res->json('user.roles'));
    }

    public function test_audience_tidak_cocok_ditolak_jika_client_id_diset(): void
    {
        config(['services.google.client_id' => 'client-id-kita.apps.googleusercontent.com']);

        Http::fake([
            'oauth2.googleapis.com/*' => Http::response([
                'email' => $this->admin->email,
                'sub' => 'g-1',
                'aud' => 'client-id-aplikasi-lain.apps.googleusercontent.com',
            ], 200),
        ]);

        $res = $this->postJson('/api/auth/google', ['credential' => 'ok']);

        $res->assertStatus(401);
        $this->assertNull($res->json('token'));
    }
}
