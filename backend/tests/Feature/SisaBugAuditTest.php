<?php

namespace Tests\Feature;

use App\Models\Absensi;
use App\Models\AuditLog;
use App\Models\LokasiKantor;
use App\Models\Role;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

/**
 * Test untuk bug yang DIPERBAIKI (A, B, D, IP) dan yang masih tertunda (C, E).
 *
 * CATATAN soal test:
 * SQLite menyimpan kolom date hasil cast Eloquent sebagai "2026-11-21 00:00:00",
 * sehingga query controller ->where('tanggal', $today) TIDAK cocok di SQLite
 * (padahal di PostgreSQL tipe date asli cocok). Karena itu baris absensi di sini
 * dimasukkan lewat raw insert agar perilakunya menyerupai PostgreSQL.
 */
class SisaBugAuditTest extends TestCase
{
    use RefreshDatabase;

    protected User $pegawai;
    protected User $admin;
    protected LokasiKantor $office;

    protected function setUp(): void
    {
        parent::setUp();

        $rolePegawai = Role::firstOrCreate(['nama' => 'Pegawai']);
        $roleAdmin = Role::firstOrCreate(['nama' => 'Admin']);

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

    protected function insertAbsensiRaw(array $override = []): void
    {
        $data = array_merge([
            'user_id' => $this->pegawai->id,
            'lokasi_kantor_id' => null,
            'tanggal' => '2026-11-21',
            'metode' => 'tugas_luar',
            'status' => 'tidak_hadir',
            'status_verifikasi' => 'ditolak',
            'alasan_penolakan' => 'Bukti tidak valid',
            'waktu_server' => '2026-11-21 07:30:00',
            'deskripsi' => 'uji',
            'is_manual' => false,
            'created_at' => now(),
            'updated_at' => now(),
        ], $override);

        DB::table('absensi')->insert($data);
    }

    // =========================================================
    // BUG A — DIPERBAIKI
    // =========================================================

    public function test_dasbor_tidak_menghitung_tugas_luar_ditolak_sebagai_hadir(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-11-21 10:00:00'));
        $this->insertAbsensiRaw();

        $res = $this->actingAs($this->admin, 'sanctum')
            ->getJson('/api/admin/dashboard-stats');

        $res->assertStatus(200);

        $this->assertSame(0, $res->json('data.tugas_luar'), 'Tugas luar yang DITOLAK tidak boleh dihitung.');
        $this->assertSame(0, $res->json('data.hadir_hari_ini'), 'Total hadir tidak boleh memasukkan yang ditolak.');
    }

    /**
     * Tugas luar yang DISETUJUI tetap harus dihitung (perbaikan tidak boleh kebablasan).
     */
    public function test_dasbor_tetap_menghitung_tugas_luar_disetujui(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-11-21 10:00:00'));
        $this->insertAbsensiRaw([
            'status' => 'hadir',
            'status_verifikasi' => 'disetujui',
            'alasan_penolakan' => null,
        ]);

        $res = $this->actingAs($this->admin, 'sanctum')
            ->getJson('/api/admin/dashboard-stats');

        $this->assertSame(1, $res->json('data.tugas_luar'));
        $this->assertSame(1, $res->json('data.hadir_hari_ini'));
    }

    // =========================================================
    // BUG B — DIPERBAIKI (tolak dengan pesan jelas)
    // =========================================================

    public function test_input_manual_tidak_membuat_presensi_ganda(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-11-21 07:30:00'));

        $this->actingAs($this->pegawai, 'sanctum')->postJson('/api/attendance/scan-qr', [
            'qr_code' => 'WAY-GALIH-PRESENSI-2026',
            'latitude' => -5.35905000,
            'longitude' => 105.30013700,
        ])->assertStatus(201);

        Carbon::setTestNow(Carbon::parse('2026-11-21 09:00:00'));

        $res = $this->actingAs($this->admin, 'sanctum')->postJson('/api/admin/absensi/manual', [
            'user_id' => $this->pegawai->id,
            'tanggal' => '2026-11-21',
            'status' => 'hadir',
            'alasan_manual' => 'Koreksi',
        ]);

        $res->assertStatus(409);

        $sah = DB::table('absensi')
            ->where('user_id', $this->pegawai->id)
            ->whereDate('tanggal', '2026-11-21')
            ->where('status', '!=', 'tidak_hadir')
            ->count();

        $this->assertSame(1, $sah, "Tidak boleh ada 2 presensi sah pada hari yang sama (ditemukan {$sah}).");
    }

    /**
     * Input manual tetap boleh jika pegawai memang belum punya presensi sah.
     */
    public function test_input_manual_tetap_bisa_dipakai_jika_belum_ada_presensi(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-11-21 09:00:00'));

        $res = $this->actingAs($this->admin, 'sanctum')->postJson('/api/admin/absensi/manual', [
            'user_id' => $this->pegawai->id,
            'tanggal' => '2026-11-21',
            'status' => 'hadir',
            'alasan_manual' => 'Pegawai bertugas di luar tanpa sinyal',
        ]);

        $res->assertStatus(201);

        $this->assertSame(1, DB::table('absensi')
            ->where('user_id', $this->pegawai->id)
            ->whereDate('tanggal', '2026-11-21')
            ->where('status', '!=', 'tidak_hadir')
            ->count());
    }

    /**
     * Input manual boleh menimpa presensi MANUAL sebelumnya (koreksi admin).
     */
    public function test_input_manual_boleh_menimpa_manual_sebelumnya(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-11-21 09:00:00'));

        $this->actingAs($this->admin, 'sanctum')->postJson('/api/admin/absensi/manual', [
            'user_id' => $this->pegawai->id,
            'tanggal' => '2026-11-21',
            'status' => 'terlambat',
            'alasan_manual' => 'Koreksi pertama',
        ])->assertStatus(201);

        $this->actingAs($this->admin, 'sanctum')->postJson('/api/admin/absensi/manual', [
            'user_id' => $this->pegawai->id,
            'tanggal' => '2026-11-21',
            'status' => 'hadir',
            'alasan_manual' => 'Koreksi kedua',
        ])->assertStatus(201);

        $jumlah = DB::table('absensi')
            ->where('user_id', $this->pegawai->id)
            ->whereDate('tanggal', '2026-11-21')
            ->count();

        $this->assertSame(1, $jumlah, 'Input manual kedua harus menimpa yang pertama, bukan menumpuk.');
    }

    // =========================================================
    // BUG D — DIPERBAIKI
    // =========================================================

    public function test_rekap_tidak_menghitung_tugas_luar_ditolak(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-11-21 10:00:00'));
        $this->insertAbsensiRaw();

        $res = $this->actingAs($this->pegawai, 'sanctum')
            ->getJson('/api/attendance/history?bulan=11&tahun=2026');

        $res->assertStatus(200);

        $this->assertSame(0, $res->json('rekap.totalTugasLuar'), 'Tugas luar ditolak tidak boleh masuk rekap.');
    }

    // =========================================================
    // IP AUDIT-LOG DIPALSUKAN — DIPERBAIKI
    // =========================================================

    public function test_audit_log_tidak_menampilkan_ip_palsu(): void
    {
        AuditLog::create([
            'user_id' => $this->admin->id,
            'aksi' => 'TAMBAH_WHITELIST',
            'entitas' => 'users',
            'entitas_id' => 999,
            'ip_address' => null,
            'user_agent' => 'phpunit',
        ]);

        $res = $this->actingAs($this->admin, 'sanctum')
            ->getJson('/api/admin/audit-logs');

        $res->assertStatus(200);

        $json = $res->getContent();
        $this->assertStringNotContainsString(
            '192.168.1.104',
            $json,
            'Audit log tidak boleh menampilkan IP karangan.'
        );
    }

    // =========================================================
    // BUG C — Cuti/izin disetujui tercermin di rekap & status hari ini
    // =========================================================

    public function test_rekap_menghitung_cuti_yang_disetujui(): void
    {
        DB::table('pengajuan')->insert([
            'user_id' => $this->pegawai->id,
            'jenis' => 'cuti',
            'tanggal_mulai' => '2026-11-20',
            'tanggal_selesai' => '2026-11-21',
            'keterangan' => 'Cuti tahunan',
            'status' => 'disetujui',
            'diproses_oleh' => $this->admin->id,
            'waktu_keputusan' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        Carbon::setTestNow(Carbon::parse('2026-11-21 10:00:00'));

        $res = $this->actingAs($this->pegawai, 'sanctum')
            ->getJson('/api/attendance/history?bulan=11&tahun=2026');

        $res->assertStatus(200);
        $this->assertSame(1, $res->json('rekap.totalIzinCuti'));
    }

    /**
     * Cuti yang masih menunggu / ditolak TIDAK boleh dihitung.
     */
    public function test_rekap_tidak_menghitung_cuti_belum_disetujui(): void
    {
        foreach (['menunggu', 'ditolak'] as $status) {
            DB::table('pengajuan')->insert([
                'user_id' => $this->pegawai->id,
                'jenis' => 'cuti',
                'tanggal_mulai' => '2026-11-20',
                'tanggal_selesai' => '2026-11-21',
                'keterangan' => "Cuti {$status}",
                'status' => $status,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        Carbon::setTestNow(Carbon::parse('2026-11-21 10:00:00'));

        $res = $this->actingAs($this->pegawai, 'sanctum')
            ->getJson('/api/attendance/history?bulan=11&tahun=2026');

        $this->assertSame(0, $res->json('rekap.totalIzinCuti'));
    }

    /**
     * /attendance/today harus menandai pegawai sedang cuti/izin disetujui.
     */
    public function test_today_menandai_sedang_cuti(): void
    {
        DB::table('pengajuan')->insert([
            'user_id' => $this->pegawai->id,
            'jenis' => 'cuti',
            'tanggal_mulai' => '2026-11-20',
            'tanggal_selesai' => '2026-11-21',
            'keterangan' => 'Cuti tahunan',
            'status' => 'disetujui',
            'diproses_oleh' => $this->admin->id,
            'waktu_keputusan' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        Carbon::setTestNow(Carbon::parse('2026-11-21 10:00:00'));

        $res = $this->actingAs($this->pegawai, 'sanctum')
            ->getJson('/api/attendance/today');

        $res->assertStatus(200)
            ->assertJsonPath('data.izin_cuti.jenis', 'cuti')
            ->assertJsonPath('data.izin_cuti.status', 'disetujui');
    }

    // =========================================================
    // is_anomali — deteksi manipulasi GPS
    // =========================================================

    public function test_deteksi_anomali_gps(): void
    {
        $svc = app(\App\Services\AttendanceService::class);

        $this->assertFalse($svc->deteksiAnomali(null), 'Tanpa akurasi tidak dianggap anomali.');
        $this->assertFalse($svc->deteksiAnomali(15.0), 'Akurasi wajar bukan anomali.');
        $this->assertFalse($svc->deteksiAnomali(1.5), 'Akurasi 1.5 m masih wajar.');

        $this->assertTrue($svc->deteksiAnomali(0.5), 'Akurasi <= 1 m terlalu sempurna (indikasi spoofing).');
        $this->assertTrue($svc->deteksiAnomali(800.0), 'Akurasi > 500 m tidak dapat dipercaya.');
    }

    /**
     * Percobaan absensi dengan akurasi tidak wajar harus tercatat is_anomali = true.
     */
    public function test_percobaan_absensi_mencatat_anomali(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-11-21 07:30:00'));

        $this->actingAs($this->pegawai, 'sanctum')->postJson('/api/attendance/scan-qr', [
            'qr_code' => 'WAY-GALIH-PRESENSI-2026',
            'latitude' => -5.35905000,
            'longitude' => 105.30013700,
            'akurasi_meter' => 0.5,
        ]);

        $this->assertSame(
            1,
            DB::table('percobaan_absensi')->where('user_id', $this->pegawai->id)->where('is_anomali', true)->count(),
            'Percobaan dengan akurasi <= 1 m harus ditandai anomali.'
        );
    }

    public function test_login_google_terlindungi_rate_limit(): void
    {
        $kena = false;

        for ($i = 0; $i < 70; $i++) {
            $res = $this->postJson('/api/auth/google', ['credential' => 'token-palsu-' . $i]);
            if ($res->status() === 429) {
                $kena = true;
                break;
            }
        }

        $this->assertTrue($kena, 'Percobaan login berulang harus dibatasi (429).');
    }
}
