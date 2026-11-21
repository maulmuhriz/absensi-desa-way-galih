<?php

namespace Tests\Feature;

use App\Models\LokasiKantor;
use App\Models\Role;
use App\Models\User;
use App\Services\AttendanceService;
use App\Services\GeofencingService;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

/**
 * Regression tests untuk konsistensi integrasi radius antara backend & frontend.
 *
 * Akar masalah: kebijakan radius diduplikasi di 3 tempat dengan aturan berbeda:
 *   1. AttendanceService::checkOutsideRadius()          -> radius + 15 (konstanta)
 *   2. AttendanceController::scanQr()                   -> radius + 15 (duplikat manual)
 *   3. frontend utils/geo.js isWithinOfficeRadius()      -> radius + min(accuracy, 50)
 *
 * Akibatnya frontend bisa menyatakan "Dalam Radius" pada jarak 170-200 m
 * padahal backend menolak, sehingga presensi sah gagal.
 *
 * Perbaikan: backend menjadi SATU-SATUNYA sumber kebijakan radius, dan
 * mengirim nilai radius efektif ke frontend lewat /office/active serta
 * pada setiap penolakan.
 */
class RadiusConsistencyTest extends TestCase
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
     * Menghasilkan koordinat pada jarak tertentu (meter) ke arah utara dari kantor.
     */
    protected function titikPadaJarak(float $meter): array
    {
        $dLat = $meter / 111320.0;

        return [
            (float) $this->office->latitude + $dLat,
            (float) $this->office->longitude,
        ];
    }

    /**
     * /office/active harus mengirim radius efektif (radius + buffer server)
     * agar frontend tidak perlu menebak sendiri.
     */
    public function test_office_active_mengirim_radius_efektif(): void
    {
        $response = $this->actingAs($this->pegawai, 'sanctum')
            ->getJson('/api/office/active');

        $response->assertStatus(200);

        $data = $response->json('data');
        $harapan = 150 + AttendanceService::MAX_GPS_BUFFER_METERS;

        $this->assertSame(150, $data['radius_meter'], 'Radius mentah kantor harus tetap dikirim.');
        $this->assertArrayHasKey('radius_efektif_m', $data, 'Frontend butuh radius efektif dari server.');
        $this->assertSame(
            $harapan,
            $data['radius_efektif_m'],
            'Radius efektif = radius_meter + MAX_GPS_BUFFER_METERS.'
        );
        $this->assertSame(
            AttendanceService::MAX_GPS_BUFFER_METERS,
            $data['buffer_meter'],
            'Buffer yang dipakai server harus transparan ke frontend.'
        );
    }

    /**
     * Penolakan QR karena di luar radius harus menyebut batas efektif
     * (yang benar-benar dipakai menolak), bukan radius mentah.
     */
    public function test_penolakan_qr_menyebut_batas_efektif_yang_benar(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-11-21 07:30:00'));

        // 200 m: di luar radius efektif 165 m
        [$lat, $lng] = $this->titikPadaJarak(200);

        $response = $this->actingAs($this->pegawai, 'sanctum')->postJson('/api/attendance/scan-qr', [
            'qr_code' => 'WAY-GALIH-PRESENSI-2026',
            'latitude' => $lat,
            'longitude' => $lng,
            'akurasi_meter' => 50,
        ]);

        $response->assertStatus(422);

        $data = $response->json('data');
        $harapan = 150 + AttendanceService::MAX_GPS_BUFFER_METERS;

        $this->assertSame(
            $harapan,
            $data['radius_maks_m'],
            'Pesan penolakan harus menyebut batas efektif, bukan radius mentah 150 m.'
        );

        // Pesan juga tidak boleh menyesatkan
        $pesan = $response->json('message');
        $this->assertStringContainsString(
            (string) $harapan,
            $pesan,
            "Pesan penolakan harus memuat angka batas efektif ({$harapan} m). Pesan aktual: {$pesan}"
        );
    }

    /**
     * Penolakan Tugas Luar harus menyebut batas efektif juga.
     */
    public function test_penolakan_tugas_luar_menyebut_batas_efektif_yang_benar(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-11-21 08:05:00'));
        Storage::fake('public');

        // 100 m: masih DI DALAM radius efektif
        [$lat, $lng] = $this->titikPadaJarak(100);

        $response = $this->actingAs($this->pegawai, 'sanctum')->postJson('/api/attendance/tugas-luar', [
            'deskripsi' => 'Coba tugas luar dari dalam kantor',
            'latitude' => $lat,
            'longitude' => $lng,
            'akurasi_meter' => 10,
            'foto_kegiatan' => UploadedFile::fake()->image('bukti.jpg'),
        ]);

        $response->assertStatus(422);

        $data = $response->json('data');
        $harapan = 150 + AttendanceService::MAX_GPS_BUFFER_METERS;

        $this->assertSame(
            $harapan,
            $data['radius_maks_m'],
            'Penolakan Tugas Luar harus menyebut batas efektif.'
        );
    }

    /**
     * akurasi_meter dari client TIDAK BOLEH mengubah keputusan radius.
     * Inilah inti bug: frontend memakai akurasi, backend tidak.
     */
    public function test_akurasi_client_tidak_mengubah_batas_efektif(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-11-21 07:30:00'));

        // 200 m dengan akurasi sangat buruk (200 m) - dulu frontend akan meloloskannya
        [$lat, $lng] = $this->titikPadaJarak(200);

        foreach ([null, 10, 50, 200] as $akurasi) {
            $payload = [
                'qr_code' => 'WAY-GALIH-PRESENSI-2026',
                'latitude' => $lat,
                'longitude' => $lng,
            ];
            if ($akurasi !== null) {
                $payload['akurasi_meter'] = $akurasi;
            }

            $response = $this->actingAs($this->pegawai, 'sanctum')
                ->postJson('/api/attendance/scan-qr', $payload);

            $response->assertStatus(422, "Akurasi {$akurasi} seharusnya tetap ditolak di 200 m.");
            $this->assertSame(
                150 + AttendanceService::MAX_GPS_BUFFER_METERS,
                $response->json('data.radius_maks_m'),
                "Akurasi {$akurasi} tidak boleh mengubah batas efektif."
            );
        }
    }

    /**
     * Titik tepat di dalam batas efektif harus diterima (batas tidak terlalu ketat).
     */
    public function test_titik_dalam_batas_efektif_diterima(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-11-21 07:30:00'));

        // 160 m < 165 m batas efektif
        [$lat, $lng] = $this->titikPadaJarak(160);

        $response = $this->actingAs($this->pegawai, 'sanctum')->postJson('/api/attendance/scan-qr', [
            'qr_code' => 'WAY-GALIH-PRESENSI-2026',
            'latitude' => $lat,
            'longitude' => $lng,
            'akurasi_meter' => 30,
        ]);

        $response->assertStatus(201)->assertJson(['success' => true]);
    }

    /**
     * Radius efektif harus mengikuti radius kantor di database, bukan hardcode.
     */
    public function test_radius_efektif_mengikuti_konfigurasi_database(): void
    {
        $this->office->update(['radius_meter' => 300]);

        $response = $this->actingAs($this->pegawai, 'sanctum')
            ->getJson('/api/office/active');

        $this->assertSame(
            300 + AttendanceService::MAX_GPS_BUFFER_METERS,
            $response->json('data.radius_efektif_m')
        );
    }

    /**
     * checkOutsideRadius dan scanQr harus memakai SATU sumber kebijakan radius.
     * Jika keduanya dipanggil dengan titik yang sama, hasilnya harus konsisten.
     */
    public function test_kebijakan_radius_tunggal_di_service(): void
    {
        $service = app(AttendanceService::class);
        $geo = app(GeofencingService::class);

        foreach ([100, 160, 164, 166, 170, 200] as $meter) {
            [$lat, $lng] = $this->titikPadaJarak($meter);

            $outside = $service->checkOutsideRadius($lat, $lng, $this->office);

            $insideManual = $geo->checkInsideRadius(
                $lat,
                $lng,
                (float) $this->office->latitude,
                (float) $this->office->longitude,
                $service->radiusEfektif($this->office)
            )['is_inside'];

            $this->assertSame(
                !$outside['is_outside'],
                $insideManual,
                "Kebijakan radius tidak konsisten pada jarak {$meter} m."
            );

            $this->assertSame(
                $service->radiusEfektif($this->office),
                $outside['radius_efektif'],
                'checkOutsideRadius harus melaporkan radius efektif.'
            );
        }
    }
}
