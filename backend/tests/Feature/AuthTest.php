<?php

namespace Tests\Feature;

use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Role::firstOrCreate(['nama' => 'Admin']);
        Role::firstOrCreate(['nama' => 'Pegawai']);
    }

    public function test_health_check_endpoint(): void
    {
        $response = $this->getJson('/api/health');

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'application' => 'Sistem Absensi Desa Way Galih',
            ]);
    }

    public function test_google_login_rejected_when_not_in_whitelist(): void
    {
        Http::fake([
            'https://oauth2.googleapis.com/tokeninfo*' => Http::response([
                'email' => 'orang.luar@gmail.com',
                'sub' => '1234567890',
            ], 200),
        ]);

        $response = $this->postJson('/api/auth/google', [
            'credential' => 'dummy_token',
        ]);

        $response->assertStatus(403)
            ->assertJsonStructure(['message']);
    }

    public function test_google_login_rejected_when_account_inactive(): void
    {
        $user = User::factory()->create([
            'email' => 'pegawai.nonaktif@desawaygalih.id',
            'status_akun' => 'Nonaktif',
        ]);

        Http::fake([
            'https://oauth2.googleapis.com/tokeninfo*' => Http::response([
                'email' => $user->email,
                'sub' => '1234567891',
            ], 200),
        ]);

        $response = $this->postJson('/api/auth/google', [
            'credential' => 'dummy_token',
        ]);

        $response->assertStatus(423)
            ->assertJsonStructure(['message']);
    }

    public function test_google_login_success_and_returns_sanctum_token(): void
    {
        $rolePegawai = Role::where('nama', 'Pegawai')->first();
        $user = User::factory()->create([
            'email' => 'budi.santoso@desawaygalih.id',
            'status_akun' => 'Aktif',
            'jabatan' => 'Kaur Perencanaan',
        ]);
        $user->roles()->attach($rolePegawai->id);

        Http::fake([
            'https://oauth2.googleapis.com/tokeninfo*' => Http::response([
                'email' => $user->email,
                'sub' => '1234567892',
                'picture' => 'https://example.com/avatar.jpg',
            ], 200),
        ]);

        $response = $this->postJson('/api/auth/google', [
            'credential' => 'valid_dummy_token',
        ]);

        $response->assertStatus(200)
            ->assertJsonStructure([
                'token',
                'user' => ['id', 'name', 'email', 'jabatan', 'roles', 'status'],
            ]);

        $this->assertDatabaseHas('users', [
            'email' => $user->email,
            'google_id' => '1234567892',
        ]);
    }

    public function test_get_current_authenticated_user_profile(): void
    {
        $rolePegawai = Role::where('nama', 'Pegawai')->first();
        $user = User::factory()->create([
            'email' => 'budi.santoso@desawaygalih.id',
            'status_akun' => 'Aktif',
            'jabatan' => 'Kaur Perencanaan',
        ]);
        $user->roles()->attach($rolePegawai->id);

        $response = $this->actingAs($user, 'sanctum')->getJson('/api/auth/me');

        $response->assertStatus(200)
            ->assertJson([
                'data' => [
                    'email' => $user->email,
                    'jabatan' => 'Kaur Perencanaan',
                    'roles' => ['Pegawai'],
                ],
            ]);
    }

    public function test_logout_revokes_token(): void
    {
        $user = User::factory()->create([
            'email' => 'budi.santoso@desawaygalih.id',
        ]);
        $token = $user->createToken('test_token')->plainTextToken;

        $response = $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/auth/logout');

        $response->assertStatus(200)
            ->assertJson(['message' => 'Berhasil logout.']);

        $this->assertDatabaseCount('personal_access_tokens', 0);
    }

    public function test_role_middleware_blocks_non_admin_from_admin_route(): void
    {
        $rolePegawai = Role::where('nama', 'Pegawai')->first();
        $user = User::factory()->create();
        $user->roles()->attach($rolePegawai->id);

        $response = $this->actingAs($user, 'sanctum')
            ->getJson('/api/admin/dashboard-stats');

        $response->assertStatus(403)
            ->assertJson(['message' => 'Akses ditolak. Anda tidak memiliki izin untuk mengakses resource ini.']);
    }

    public function test_role_middleware_allows_admin(): void
    {
        $roleAdmin = Role::where('nama', 'Admin')->first();
        $admin = User::factory()->create();
        $admin->roles()->attach($roleAdmin->id);

        $response = $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/dashboard-stats');

        $response->assertStatus(200)
            ->assertJsonStructure(['success', 'data']);
    }
}
