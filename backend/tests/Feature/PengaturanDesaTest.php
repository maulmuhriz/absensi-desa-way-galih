<?php

namespace Tests\Feature;

use App\Models\PengaturanDesa;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Fitur: nama & NIPD Kepala Desa / Sekretaris Desa dapat diubah dari dasbor
 * admin, sehingga pergantian pejabat tidak perlu mengubah kode.
 */
class PengaturanDesaTest extends TestCase
{
    use RefreshDatabase;

    protected User $admin;
    protected User $pegawai;

    protected function setUp(): void
    {
        parent::setUp();

        $roleAdmin = Role::firstOrCreate(['nama' => 'Admin']);
        $rolePegawai = Role::firstOrCreate(['nama' => 'Pegawai']);

        $this->admin = User::factory()->create([
            'email' => 'admin@desawaygalih.id',
            'status_akun' => 'Aktif',
        ]);
        $this->admin->roles()->attach($roleAdmin);

        $this->pegawai = User::factory()->create([
            'email' => 'pegawai@desawaygalih.id',
            'status_akun' => 'Aktif',
        ]);
        $this->pegawai->roles()->attach($rolePegawai);

        PengaturanDesa::simpanBanyak([
            'kades_nama' => 'Ohyul, S.Sos.',
            'kades_nipd' => '19700101 199001 1 001',
            'kades_jabatan' => 'Kepala Desa Way Galih',
            'sekdes_nama' => 'Siti Aminah',
            'sekdes_nipd' => '19850202 200802 2 002',
            'sekdes_jabatan' => 'Sekretaris Desa Way Galih',
        ]);
    }

    public function test_admin_dapat_membaca_pengaturan_pejabat(): void
    {
        $res = $this->actingAs($this->admin, 'sanctum')
            ->getJson('/api/admin/pengaturan-desa');

        $res->assertStatus(200)
            ->assertJsonPath('data.kades_nama', 'Ohyul, S.Sos.')
            ->assertJsonPath('data.sekdes_nama', 'Siti Aminah');
    }

    public function test_admin_dapat_mengubah_nama_dan_nipd_pejabat(): void
    {
        $res = $this->actingAs($this->admin, 'sanctum')
            ->patchJson('/api/admin/pengaturan-desa', [
                'kades_nama' => 'Budi Santoso, S.H.',
                'kades_nipd' => '19750505 199503 1 003',
                'sekdes_nama' => 'Andi Wijaya',
                'sekdes_nipd' => '19900303 201203 1 004',
            ]);

        $res->assertStatus(200)
            ->assertJsonPath('data.kades_nama', 'Budi Santoso, S.H.')
            ->assertJsonPath('data.sekdes_nipd', '19900303 201203 1 004');

        $this->assertSame('Budi Santoso, S.H.', PengaturanDesa::ambil('kades_nama'));
        $this->assertSame('Andi Wijaya', PengaturanDesa::ambil('sekdes_nama'));
    }

    public function test_perubahan_pengaturan_tercatat_di_audit_log(): void
    {
        $this->actingAs($this->admin, 'sanctum')
            ->patchJson('/api/admin/pengaturan-desa', ['kades_nama' => 'Pejabat Baru'])
            ->assertStatus(200);

        $this->assertDatabaseHas('audit_logs', [
            'aksi' => 'UBAH_PENGATURAN_DESA',
            'entitas' => 'pengaturan_desa',
        ]);
    }

    public function test_pegawai_tidak_boleh_mengubah_pengaturan(): void
    {
        $this->actingAs($this->pegawai, 'sanctum')
            ->patchJson('/api/admin/pengaturan-desa', ['kades_nama' => 'Disusupkan'])
            ->assertStatus(403);

        $this->assertSame('Ohyul, S.Sos.', PengaturanDesa::ambil('kades_nama'));
    }

    public function test_pegawai_dapat_membaca_pengaturan_untuk_pdf(): void
    {
        $res = $this->actingAs($this->pegawai, 'sanctum')
            ->getJson('/api/pengaturan-desa');

        $res->assertStatus(200)
            ->assertJsonPath('data.kades_nama', 'Ohyul, S.Sos.')
            ->assertJsonPath('data.sekdes_nipd', '19850202 200802 2 002');
    }

    public function test_kunci_tidak_dikenal_diabaikan(): void
    {
        $this->actingAs($this->admin, 'sanctum')
            ->patchJson('/api/admin/pengaturan-desa', [
                'kades_nama' => 'Sah',
                'kunci_berbahaya' => 'nilai',
            ])
            ->assertStatus(200);

        $this->assertNull(PengaturanDesa::ambil('kunci_berbahaya'));
    }

    public function test_validasi_panjang_nama(): void
    {
        $this->actingAs($this->admin, 'sanctum')
            ->patchJson('/api/admin/pengaturan-desa', [
                'kades_nama' => str_repeat('A', 200),
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('kades_nama');
    }
}
