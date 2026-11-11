<?php

namespace Tests\Feature;

use App\Models\Absensi;
use App\Models\Role;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminTugasLuarVerificationTest extends TestCase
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
            'email' => 'kades@waygalih.desa.id',
            'status_akun' => 'Aktif',
        ]);
        $this->admin->roles()->attach($roleAdmin);

        $this->pegawai = User::factory()->create([
            'email' => 'staf@waygalih.desa.id',
            'status_akun' => 'Aktif',
        ]);
        $this->pegawai->roles()->attach($rolePegawai);
    }

    public function test_admin_can_reject_tugas_luar_presensi_with_reason(): void
    {
        $today = Carbon::today()->toDateString();

        // Absensi tugas luar tersimpan otomatis hadir & disetujui di awal
        $absensi = Absensi::create([
            'user_id' => $this->pegawai->id,
            'tanggal' => $today,
            'metode' => 'tugas_luar',
            'status' => 'hadir',
            'status_verifikasi' => 'disetujui',
            'waktu_server' => Carbon::now(),
            'deskripsi' => 'Koordinasi program stunting di dusun',
        ]);

        $this->assertEquals('hadir', $absensi->status);
        $this->assertEquals('disetujui', $absensi->status_verifikasi);

        // Admin menolak presensi tugas luar karena bukti tidak valid
        $response = $this->actingAs($this->admin, 'sanctum')->patchJson("/api/admin/absensi/{$absensi->id}/verifikasi-tugas-luar", [
            'action' => 'tolak',
            'alasan_penolakan' => 'Foto blur dan tidak memperlihatkan lokasi penugasan resmi.',
        ]);

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'id' => $absensi->id,
                    'status' => 'tidak_hadir',
                    'status_verifikasi' => 'ditolak',
                    'alasan_penolakan' => 'Foto blur dan tidak memperlihatkan lokasi penugasan resmi.',
                    'diverifikasi_oleh' => $this->admin->id,
                ],
            ]);

        $absensi->refresh();
        $this->assertEquals('tidak_hadir', $absensi->status);
        $this->assertEquals('ditolak', $absensi->status_verifikasi);
        $this->assertEquals('Foto blur dan tidak memperlihatkan lokasi penugasan resmi.', $absensi->alasan_penolakan);

        // Admin dapat memulihkan kembali jika klarifikasi diterima
        $responseRestore = $this->actingAs($this->admin, 'sanctum')->patchJson("/api/admin/absensi/{$absensi->id}/verifikasi-tugas-luar", [
            'action' => 'setujui',
        ]);

        $responseRestore->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'status' => 'hadir',
                    'status_verifikasi' => 'disetujui',
                    'alasan_penolakan' => null,
                ],
            ]);

        $absensi->refresh();
        $this->assertEquals('hadir', $absensi->status);
        $this->assertEquals('disetujui', $absensi->status_verifikasi);
        $this->assertNull($absensi->alasan_penolakan);
    }
}
