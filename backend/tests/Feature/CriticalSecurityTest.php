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

/**
 * Regression tests untuk 5 bug kritis hasil audit.
 *
 * #1 Tugas Luar tidak memvalidasi geofence (bypass radius)  -> wajib DI LUAR radius
 * #2 qr_code_value bocor ke semua pegawai via /office/active
 * #3 Auto-sync koordinat kantor dari scan admin (backdoor konfigurasi)
 * #4 env() dipakai di Service -> null saat config:cache
 * #5 akurasi_meter dari client memperlebar radius di server
 */
class CriticalSecurityTest extends TestCase
{
    use RefreshDatabase;

    protected User $pegawai;
    protected User $admin;
    protected LokasiKantor $office;

    protected function setUp(): void
    {
        parent::setUp();

        $roleAdmin = Role::firstOrCreate(['nama' => 'Admin']);
        $rolePegawai = Role::firstOrCreate(['nama' => 'Pegawai']);

        $this->pegawai = User::factory()->create([
            'email' => 'pegawai@desawaygalih.id',
            'status_akun' => 'Aktif',
        ]);
        $this->pegawai->roles()->attach($rolePegawai);

        $this->admin = User::factory()->create([
            'email' => 'admin@desawaygalih.id',
            'status_akun' => 'Aktif',
        ]);
        $this->admin->roles()->attach($roleAdmin);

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
     * BUG #1: Tugas Luar harus DITOLAK jika pegawai terbukti masih DI DALAM radius kantor.
     * Tanpa ini, pegawai bisa absen dari rumah lewat menu Tugas Luar.
     */
    public function test_tugas_luar_ditolak_jika_masih_di_dalam_radius_kantor(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-11-21 08:05:00'));
        Storage::fake('public');

        $response = $this->actingAs($this->pegawai, 'sanctum')->postJson('/api/attendance/tugas-luar', [
            'deskripsi' => 'Coba absen dari dalam kantor',
            // Koordinat persis di titik kantor -> jelas di dalam radius
            'latitude' => -5.35905000,
            'longitude' => 105.30013700,
            'akurasi_meter' => 5,
            'foto_kegiatan' => UploadedFile::fake()->image('bukti.jpg'),
        ]);

        $response->assertStatus(422)
            ->assertJson(['success' => false]);

        $this->assertStringContainsString(
            'radius',
            strtolower($response->json('message'))
        );

        // Tidak boleh ada baris absensi yang tercatat
        $this->assertDatabaseMissing('absensi', [
            'user_id' => $this->pegawai->id,
            'metode' => 'tugas_luar',
        ]);
    }

    /**
     * BUG #1 (sisi positif): Tugas Luar tetap diterima jika pegawai benar-benar di luar radius.
     */
    public function test_tugas_luar_diterima_jika_terbukti_di_luar_radius(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-11-21 08:05:00'));
        Storage::fake('public');

        // ~1.1 km dari kantor
        $response = $this->actingAs($this->pegawai, 'sanctum')->postJson('/api/attendance/tugas-luar', [
            'deskripsi' => 'Monitoring posyandu di dusun',
            'latitude' => -5.36900000,
            'longitude' => 105.30013700,
            'akurasi_meter' => 10,
            'foto_kegiatan' => UploadedFile::fake()->image('bukti.jpg'),
        ]);

        $response->assertStatus(201)->assertJson(['success' => true]);

        $this->assertDatabaseHas('absensi', [
            'user_id' => $this->pegawai->id,
            'metode' => 'tugas_luar',
            'status' => 'hadir',
        ]);
    }

    /**
     * BUG #1: Tugas Luar tanpa koordinat GPS sama sekali harus ditolak,
     * karena tidak bisa dibuktikan pegawai berada di luar kantor.
     */
    public function test_tugas_luar_ditolak_tanpa_koordinat_gps(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-11-21 08:05:00'));
        Storage::fake('public');

        $response = $this->actingAs($this->pegawai, 'sanctum')->postJson('/api/attendance/tugas-luar', [
            'deskripsi' => 'Tanpa koordinat',
            'foto_kegiatan' => UploadedFile::fake()->image('bukti.jpg'),
        ]);

        $response->assertStatus(422)->assertJson(['success' => false]);
    }

    /**
     * BUG #2: qr_code_value adalah rahasia kantor. Tidak boleh dikirim
     * ke endpoint yang bisa diakses pegawai biasa.
     */
    public function test_office_active_tidak_membocorkan_qr_code_value_ke_pegawai(): void
    {
        $response = $this->actingAs($this->pegawai, 'sanctum')->getJson('/api/office/active');

        $response->assertStatus(200);
        $this->assertArrayNotHasKey('qr_code_value', $response->json('data'));
    }

    /**
     * BUG #2 (sisi positif): Admin tetap butuh qr_code_value untuk mencetak QR.
     */
    public function test_office_active_tetap_mengirim_qr_code_value_untuk_admin(): void
    {
        $response = $this->actingAs($this->admin, 'sanctum')->getJson('/api/office/active');

        $response->assertStatus(200);
        $this->assertSame('WAY-GALIH-PRESENSI-2026', $response->json('data.qr_code_value'));
    }

    /**
     * BUG #3: Scan admin di luar radius tidak boleh menggeser titik kantor
     * secara diam-diam (backdoor konfigurasi global).
     */
    public function test_scan_admin_di_luar_radius_tidak_mengubah_koordinat_kantor(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-11-21 08:05:00'));

        $latAwal = (float) $this->office->latitude;
        $lngAwal = (float) $this->office->longitude;

        // Admin scan dari ~5 km jauhnya dengan QR yang valid
        $this->actingAs($this->admin, 'sanctum')->postJson('/api/attendance/scan-qr', [
            'latitude' => -5.40000000,
            'longitude' => 105.30013700,
            'akurasi_meter' => 10,
            'qr_code' => 'WAY-GALIH-PRESENSI-2026',
        ]);

        $this->office->refresh();

        $this->assertEqualsWithDelta($latAwal, (float) $this->office->latitude, 0.0000001,
            'Koordinat kantor tidak boleh berubah karena scan admin di luar radius.');
        $this->assertEqualsWithDelta($lngAwal, (float) $this->office->longitude, 0.0000001);
    }

    /**
     * BUG #5: akurasi_meter dikirim dari client. Client tidak boleh bisa
     * memperlebar radius efektif dengan mengirim angka akurasi besar.
     */
    public function test_akurasi_meter_dari_client_tidak_memperlebar_radius(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-11-21 08:05:00'));

        // ~180 m dari kantor (radius kantor 150 m).
        // Tanpa bantuan client: 150 + buffer default 15 = 165 m -> 180 m DITOLAK (benar).
        // Tapi jika server percaya akurasi_meter=50 dari client: 150 + 50 = 200 m -> 180 m LOLOS (bug).
        $response = $this->actingAs($this->pegawai, 'sanctum')->postJson('/api/attendance/scan-qr', [
            'latitude' => -5.36066670,
            'longitude' => 105.30013700,
            'akurasi_meter' => 50,
            'qr_code' => 'WAY-GALIH-PRESENSI-2026',
        ]);

        $response->assertStatus(422)
            ->assertJson(['success' => false]);

        $this->assertDatabaseMissing('absensi', [
            'user_id' => $this->pegawai->id,
            'metode' => 'qr',
        ]);
    }

    /**
     * BUG #4: CloudinaryService harus membaca konfigurasi lewat config(),
     * bukan env(), agar tetap bekerja setelah `php artisan config:cache`.
     */
    public function test_cloudinary_service_membaca_config_bukan_env(): void
    {
        $source = file_get_contents(app_path('Services/CloudinaryService.php'));

        // Hanya deteksi pemanggilan env() yang sebenarnya, bukan kata "env()" di komentar.
        $this->assertDoesNotMatchRegularExpression(
            "/env\s*\(\s*['\"]/",
            $source,
            'CloudinaryService tidak boleh memakai env() langsung — gunakan config() agar aman saat config:cache.'
        );
        $this->assertStringContainsString('config(', $source);
    }

    /**
     * BUG #4: konfigurasi Cloudinary harus terdaftar di config/services.php
     */
    public function test_cloudinary_terdaftar_di_config_services(): void
    {
        $this->assertNotNull(
            config('services.cloudinary'),
            'Cloudinary harus punya entri di config/services.php.'
        );
    }
}
