<?php

namespace Tests\Feature;

use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Test untuk penambahan field Jabatan dan validasi Nomor HP/WhatsApp
 * pada endpoint pendaftaran whitelist pegawai.
 */
class AdminUserWhitelistTest extends TestCase
{
    use RefreshDatabase;

    protected User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $roleAdmin = Role::firstOrCreate(['nama' => 'Admin']);
        Role::firstOrCreate(['nama' => 'Pegawai']);

        $this->admin = User::factory()->create([
            'email' => 'admin@desawaygalih.id',
            'status_akun' => 'Aktif',
        ]);
        $this->admin->roles()->attach($roleAdmin);
    }

    protected function payload(array $overrides = []): array
    {
        return array_merge([
            'name' => 'Budi Santoso, S.Kom.',
            'email' => 'budi@desawaygalih.id',
            'jabatan' => 'Kaur Keuangan',
            'no_hp' => '081234567890',
            'role' => 'Pegawai',
        ], $overrides);
    }

    public function test_bisa_menambah_pegawai_dengan_jabatan(): void
    {
        $response = $this->actingAs($this->admin, 'sanctum')
            ->postJson('/api/admin/users', $this->payload());

        $response->assertStatus(201)->assertJson(['success' => true]);

        $this->assertDatabaseHas('users', [
            'email' => 'budi@desawaygalih.id',
            'jabatan' => 'Kaur Keuangan',
            'no_hp' => '081234567890',
        ]);
    }

    public function test_jabatan_opsional(): void
    {
        $response = $this->actingAs($this->admin, 'sanctum')
            ->postJson('/api/admin/users', $this->payload(['jabatan' => null]));

        $response->assertStatus(201);
    }

    public function test_nomor_hp_terlalu_pendek_ditolak(): void
    {
        $response = $this->actingAs($this->admin, 'sanctum')
            ->postJson('/api/admin/users', $this->payload(['no_hp' => '0812']));

        $response->assertStatus(422);
        $response->assertJsonValidationErrors('no_hp');

        $this->assertDatabaseMissing('users', ['email' => 'budi@desawaygalih.id']);
    }

    public function test_nomor_hp_terlalu_panjang_ditolak(): void
    {
        // 20 digit - melebihi batas wajar nomor Indonesia
        $response = $this->actingAs($this->admin, 'sanctum')
            ->postJson('/api/admin/users', $this->payload(['no_hp' => '08123456789012345678']));

        $response->assertStatus(422);
        $response->assertJsonValidationErrors('no_hp');
    }

    public function test_nomor_hp_mengandung_huruf_ditolak(): void
    {
        $response = $this->actingAs($this->admin, 'sanctum')
            ->postJson('/api/admin/users', $this->payload(['no_hp' => '0812abc67890']));

        $response->assertStatus(422);
        $response->assertJsonValidationErrors('no_hp');
    }

    public function test_nomor_hp_tidak_boleh_semua_nol(): void
    {
        $response = $this->actingAs($this->admin, 'sanctum')
            ->postJson('/api/admin/users', $this->payload(['no_hp' => '0000000000']));

        $response->assertStatus(422);
        $response->assertJsonValidationErrors('no_hp');
    }

    /**
     * Format penulisan yang lazim dipakai pegawai harus diterima,
     * dan disimpan dalam bentuk digit yang sudah dinormalisasi.
     */
    public function test_format_nomor_hp_lazim_dinormalisasi(): void
    {
        $kasus = [
            ['0812-3456-7890', '081234567890'],
            ['0812 3456 7890', '081234567890'],
            ['+6281234567890', '081234567890'],
            ['6281234567890', '081234567890'],
        ];

        foreach ($kasus as [$input, $harapan]) {
            $email = 'uji' . md5($input) . '@desawaygalih.id';

            $response = $this->actingAs($this->admin, 'sanctum')
                ->postJson('/api/admin/users', $this->payload([
                    'email' => $email,
                    'no_hp' => $input,
                ]));

            $response->assertStatus(201, "Format '{$input}' seharusnya diterima.");

            $this->assertDatabaseHas('users', [
                'email' => $email,
                'no_hp' => $harapan,
            ]);
        }
    }

    public function test_nomor_hp_kosong_diperbolehkan(): void
    {
        $response = $this->actingAs($this->admin, 'sanctum')
            ->postJson('/api/admin/users', $this->payload(['no_hp' => '']));

        $response->assertStatus(201);
    }
}
