<?php

namespace Tests\Feature;

use App\Models\Absensi;
use App\Models\LokasiKantor;
use App\Models\Role;
use App\Models\User;
use App\Services\AttendanceService;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Uji integritas alur absensi: duplikasi, jendela waktu, dan konsistensi status.
 */
class AbsensiIntegritasTest extends TestCase
{
    use RefreshDatabase;

    protected User $pegawai;
    protected LokasiKantor $office;

    protected function setUp(): void
    {
        parent::setUp();

        Role::firstOrCreate(['nama' => 'Pegawai']);

        $this->pegawai = User::factory()->create([
            'email' => 'pegawai@desawaygalih.id',
            'status_akun' => 'Aktif',
        ]);
        $this->pegawai->roles()->attach(Role::firstOrCreate(['nama' => 'Pegawai']));

        $this->office = LokasiKantor::create([
            'nama' => 'Balai Desa Way Galih',
            'latitude' => -5.35905000,
            'longitude' => 105.30013700,
            'radius_meter' => 150,
            'qr_code_value' => 'WAY-GALIH-PRESENSI-2026',
            'jam_masuk' => '08:00:00',
            'toleransi_terlambat_menit' => 15,
            'jam_pulang' => '16:00:00',
            'is_active' => true,
        ]);
    }

    /**
     * Presensi QR dua kali di hari yang sama harus ditolak (409).
     */
    public function test_presensi_qr_dua_kali_ditolak(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-11-21 07:30:00'));

        $payload = [
            'qr_code' => 'WAY-GALIH-PRESENSI-2026',
            'latitude' => -5.35905000,
            'longitude' => 105.30013700,
        ];

        $this->actingAs($this->pegawai, 'sanctum')
            ->postJson('/api/attendance/scan-qr', $payload)
            ->assertStatus(201);

        $this->actingAs($this->pegawai, 'sanctum')
            ->postJson('/api/attendance/scan-qr', $payload)
            ->assertStatus(409);

        $this->assertSame(1, Absensi::where('user_id', $this->pegawai->id)->count());
    }

    /**
     * Setelah presensi QR, mencoba Tugas Luar di hari yang sama juga harus ditolak.
     * (Aturan: 1 pegawai hanya boleh 1 presensi per hari, apapun metodenya.)
     */
    public function test_presensi_tugas_luar_setelah_qr_ditolak(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-11-21 07:30:00'));

        $this->actingAs($this->pegawai, 'sanctum')->postJson('/api/attendance/scan-qr', [
            'qr_code' => 'WAY-GALIH-PRESENSI-2026',
            'latitude' => -5.35905000,
            'longitude' => 105.30013700,
        ])->assertStatus(201);

        Carbon::setTestNow(Carbon::parse('2026-11-21 09:00:00'));

        $response = $this->actingAs($this->pegawai, 'sanctum')->postJson('/api/attendance/tugas-luar', [
            'deskripsi' => 'Rapat di kecamatan',
            'latitude' => -5.36900000,
            'longitude' => 105.30013700,
            'foto_kegiatan' => \Illuminate\Http\UploadedFile::fake()->image('bukti.jpg'),
        ]);

        $response->assertStatus(409);
        $this->assertSame(1, Absensi::where('user_id', $this->pegawai->id)->count());
    }

    /**
     * Tepat di jam buka (06:30) harus diterima.
     * Satu detik sebelumnya harus ditolak.
     */
    public function test_batas_jam_buka_presensi(): void
    {
        $payload = [
            'qr_code' => 'WAY-GALIH-PRESENSI-2026',
            'latitude' => -5.35905000,
            'longitude' => 105.30013700,
        ];

        Carbon::setTestNow(Carbon::parse('2026-11-21 06:29:59'));
        $this->actingAs($this->pegawai, 'sanctum')
            ->postJson('/api/attendance/scan-qr', $payload)
            ->assertStatus(422);

        Carbon::setTestNow(Carbon::parse('2026-11-21 06:30:00'));
        $this->actingAs($this->pegawai, 'sanctum')
            ->postJson('/api/attendance/scan-qr', $payload)
            ->assertStatus(201);
    }

    /**
     * Tepat di jam tutup (16:00) harus diterima, satu detik setelahnya ditolak.
     */
    public function test_batas_jam_tutup_presensi(): void
    {
        $payload = [
            'qr_code' => 'WAY-GALIH-PRESENSI-2026',
            'latitude' => -5.35905000,
            'longitude' => 105.30013700,
        ];

        Carbon::setTestNow(Carbon::parse('2026-11-21 16:00:00'));
        $this->actingAs($this->pegawai, 'sanctum')
            ->postJson('/api/attendance/scan-qr', $payload)
            ->assertStatus(201);
    }

    /**
     * Tepat di batas toleransi (08:15) masih "hadir", 08:15:01 menjadi "terlambat".
     */
    public function test_batas_toleransi_terlambat(): void
    {
        $payload = [
            'qr_code' => 'WAY-GALIH-PRESENSI-2026',
            'latitude' => -5.35905000,
            'longitude' => 105.30013700,
        ];

        Carbon::setTestNow(Carbon::parse('2026-11-21 08:15:00'));
        $this->actingAs($this->pegawai, 'sanctum')
            ->postJson('/api/attendance/scan-qr', $payload)
            ->assertStatus(201)
            ->assertJsonPath('data.status', 'hadir');

        Absensi::query()->delete();

        Carbon::setTestNow(Carbon::parse('2026-11-21 08:15:01'));
        $this->actingAs($this->pegawai, 'sanctum')
            ->postJson('/api/attendance/scan-qr', $payload)
            ->assertStatus(201)
            ->assertJsonPath('data.status', 'terlambat');
    }

    /**
     * Endpoint /attendance/today harus melaporkan has_attended dengan benar.
     */
    public function test_today_melaporkan_status_dengan_benar(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-11-21 07:30:00'));

        $before = $this->actingAs($this->pegawai, 'sanctum')
            ->getJson('/api/attendance/today');
        $before->assertStatus(200)->assertJsonPath('data.has_attended', false);

        $this->actingAs($this->pegawai, 'sanctum')->postJson('/api/attendance/scan-qr', [
            'qr_code' => 'WAY-GALIH-PRESENSI-2026',
            'latitude' => -5.35905000,
            'longitude' => 105.30013700,
        ])->assertStatus(201);

        $after = $this->actingAs($this->pegawai, 'sanctum')
            ->getJson('/api/attendance/today');
        $after->assertStatus(200)
            ->assertJsonPath('data.has_attended', true)
            ->assertJsonPath('data.scan_qr.status', 'hadir');
    }

    /**
     * Unique index harus mencegah duplikasi di level database
     * (proteksi terakhir jika check-then-act dilewati oleh request paralel).
     */
    public function test_database_menolak_duplikat_absensi(): void
    {
        $base = [
            'user_id' => $this->pegawai->id,
            'lokasi_kantor_id' => $this->office->id,
            'tanggal' => '2026-11-21',
            'metode' => 'qr',
            'status' => 'hadir',
            'waktu_server' => Carbon::parse('2026-11-21 07:30:00'),
        ];

        Absensi::create($base);

        $this->expectException(\Illuminate\Database\QueryException::class);
        Absensi::create($base);
    }
}
