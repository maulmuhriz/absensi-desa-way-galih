<?php

namespace Tests\Feature;

use App\Models\Absensi;
use App\Models\LokasiKantor;
use App\Models\Role;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AttendanceExclusivityTest extends TestCase
{
    use RefreshDatabase;

    protected User $user;
    protected LokasiKantor $office;

    protected function setUp(): void
    {
        parent::setUp();

        Role::firstOrCreate(['nama' => 'Admin']);
        $rolePegawai = Role::firstOrCreate(['nama' => 'Pegawai']);

        $this->user = User::factory()->create([
            'email' => 'pegawai.desa@desawaygalih.id',
            'status_akun' => 'Aktif',
        ]);
        $this->user->roles()->attach($rolePegawai);

        $this->office = LokasiKantor::create([
            'nama' => 'Balai Desa Way Galih',
            'latitude' => -5.37210200,
            'longitude' => 105.32891100,
            'radius_meter' => 100,
            'qr_code_value' => 'WAY-GALIH-PRESENSI-2026',
            'jam_masuk' => '08:00:00',
            'toleransi_terlambat_menit' => 15,
            'jam_pulang' => '16:00:00',
            'is_active' => true,
        ]);
    }

    public function test_user_who_scanned_qr_cannot_submit_tugas_luar(): void
    {
        $today = Carbon::today()->toDateString();
        $now = Carbon::now();

        // 1. Catat absensi QR hari ini
        Absensi::create([
            'user_id' => $this->user->id,
            'lokasi_kantor_id' => $this->office->id,
            'tanggal' => $today,
            'metode' => 'qr',
            'status' => 'hadir',
            'waktu_server' => $now,
            'latitude' => -5.37210200,
            'longitude' => 105.32891100,
            'deskripsi' => 'Presensi QR',
        ]);

        Storage::fake('public');
        $file = UploadedFile::fake()->image('bukti.jpg');

        // 2. Coba kirim presensi tugas luar
        $response = $this->actingAs($this->user, 'sanctum')->postJson('/api/attendance/tugas-luar', [
            'deskripsi' => 'Monitoring Posyandu Desa',
            'latitude' => -5.37500000,
            'longitude' => 105.33000000,
            'foto_kegiatan' => $file,
        ]);

        $response->assertStatus(409)
            ->assertJson([
                'success' => false,
            ]);
        $this->assertStringContainsString('Pindai QR Code Kantor', $response->json('message'));
    }

    public function test_user_who_submitted_tugas_luar_cannot_scan_qr(): void
    {
        $today = Carbon::today()->toDateString();
        $now = Carbon::now();

        // 1. Catat absensi tugas luar hari ini
        Absensi::create([
            'user_id' => $this->user->id,
            'lokasi_kantor_id' => null,
            'tanggal' => $today,
            'metode' => 'tugas_luar',
            'status' => 'hadir',
            'waktu_server' => $now,
            'latitude' => -5.37500000,
            'longitude' => 105.33000000,
            'deskripsi' => 'Kunjungan dinas luar',
        ]);

        // 2. Coba scan QR kantor
        $response = $this->actingAs($this->user, 'sanctum')->postJson('/api/attendance/scan-qr', [
            'latitude' => -5.37210200,
            'longitude' => 105.32891100,
            'qr_code' => 'WAY-GALIH-PRESENSI-2026',
        ]);

        $response->assertStatus(409)
            ->assertJson([
                'success' => false,
            ]);
        $this->assertStringContainsString('Tugas Luar Kantor', $response->json('message'));
    }
}
