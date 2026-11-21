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
 * BUG #4: Presensi Tugas Luar yang DITOLAK admin tetap memblokir pegawai
 * untuk presensi ulang di hari yang sama.
 *
 * Penyebab: getTodayAttendance() menganggap setiap baris absensi sebagai
 * "sudah absen", termasuk baris yang sudah dibatalkan admin
 * (status = tidak_hadir, status_verifikasi = ditolak). Selain itu unique index
 * (user_id, tanggal, metode) membuat insert ulang gagal.
 *
 * Perbaikan yang diharapkan:
 * - Presensi yang ditolak admin TIDAK menghalangi presensi QR di hari yang sama.
 * - Pegawai boleh mengirim ulang Tugas Luar (baris lama diganti, bukan ditumpuk).
 */
class PresensiUlangSetelahDitolakTest extends TestCase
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

    /**
     * Membuat baris absensi Tugas Luar yang sudah ditolak admin.
     */
    protected function buatTugasLuarDitolak(): Absensi
    {
        return Absensi::create([
            'user_id' => $this->pegawai->id,
            'lokasi_kantor_id' => null,
            'tanggal' => '2026-11-21',
            'metode' => 'tugas_luar',
            'status' => 'tidak_hadir',
            'status_verifikasi' => 'ditolak',
            'alasan_penolakan' => 'Foto tidak membuktikan berada di lokasi tugas.',
            'diverifikasi_oleh' => $this->admin->id,
            'waktu_verifikasi' => Carbon::parse('2026-11-21 09:00:00'),
            'waktu_server' => Carbon::parse('2026-11-21 07:30:00'),
            'deskripsi' => 'Monitoring posyandu',
            'is_manual' => false,
        ]);
    }

    /**
     * Inti bug: setelah Tugas Luar ditolak, pegawai harus bisa absen QR.
     */
    public function test_setelah_tugas_luar_ditolak_bisa_absen_qr(): void
    {
        $this->buatTugasLuarDitolak();

        Carbon::setTestNow(Carbon::parse('2026-11-21 10:00:00'));

        $response = $this->actingAs($this->pegawai, 'sanctum')->postJson('/api/attendance/scan-qr', [
            'qr_code' => 'WAY-GALIH-PRESENSI-2026',
            'latitude' => -5.35905000,
            'longitude' => 105.30013700,
        ]);

        $response->assertStatus(201)->assertJson(['success' => true]);

        // Harus ada tepat 1 presensi sah hari ini (QR), dan baris tugas luar
        // yang ditolak tidak lagi dihitung sebagai kehadiran.
        $sah = Absensi::where('user_id', $this->pegawai->id)
            ->whereDate('tanggal', '2026-11-21')
            ->where('status', '!=', 'tidak_hadir')
            ->count();

        $this->assertSame(1, $sah, 'Hanya presensi QR yang sah yang boleh terhitung.');
    }

    /**
     * Setelah ditolak, pegawai boleh mengirim ulang Tugas Luar.
     * Baris lama harus diganti (tidak menumpuk / tidak kena unique constraint).
     */
    public function test_setelah_tugas_luar_ditolak_bisa_kirim_ulang_tugas_luar(): void
    {
        Storage::fake('public');
        $this->buatTugasLuarDitolak();

        Carbon::setTestNow(Carbon::parse('2026-11-21 10:00:00'));

        $response = $this->actingAs($this->pegawai, 'sanctum')->postJson('/api/attendance/tugas-luar', [
            'deskripsi' => 'Kirim ulang dengan bukti foto yang lebih jelas',
            'latitude' => -5.36900000,
            'longitude' => 105.30013700,
            'akurasi_meter' => 10,
            'foto_kegiatan' => UploadedFile::fake()->image('bukti-baru.jpg'),
        ]);

        $response->assertStatus(201)->assertJson(['success' => true]);

        // Hanya boleh ada SATU baris tugas luar untuk hari itu.
        $jumlah = Absensi::where('user_id', $this->pegawai->id)
            ->whereDate('tanggal', '2026-11-21')
            ->where('metode', 'tugas_luar')
            ->count();

        $this->assertSame(1, $jumlah, 'Baris tugas luar yang ditolak harus diganti, bukan ditumpuk.');

        // Dan statusnya kembali menjadi calon hadir (menunggu verifikasi admin).
        $this->assertDatabaseHas('absensi', [
            'user_id' => $this->pegawai->id,
            'metode' => 'tugas_luar',
            'status' => 'hadir',
            'status_verifikasi' => 'disetujui',
        ]);
    }

    /**
     * Presensi yang SUDAH SAH (QR hadir) tetap harus memblokir presensi kedua.
     * Perbaikan tidak boleh melonggarkan aturan 1x per hari.
     */
    public function test_presensi_sah_tetap_memblokir_presensi_kedua(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-11-21 07:30:00'));

        $this->actingAs($this->pegawai, 'sanctum')->postJson('/api/attendance/scan-qr', [
            'qr_code' => 'WAY-GALIH-PRESENSI-2026',
            'latitude' => -5.35905000,
            'longitude' => 105.30013700,
        ])->assertStatus(201);

        // Percobaan kedua tetap harus ditolak
        $this->actingAs($this->pegawai, 'sanctum')->postJson('/api/attendance/scan-qr', [
            'qr_code' => 'WAY-GALIH-PRESENSI-2026',
            'latitude' => -5.35905000,
            'longitude' => 105.30013700,
        ])->assertStatus(409);
    }

    /**
     * /attendance/today harus melaporkan has_attended = false jika satu-satunya
     * presensi hari itu sudah ditolak admin.
     */
    public function test_today_tidak_menghitung_presensi_yang_ditolak(): void
    {
        $this->buatTugasLuarDitolak();

        Carbon::setTestNow(Carbon::parse('2026-11-21 10:00:00'));

        $response = $this->actingAs($this->pegawai, 'sanctum')
            ->getJson('/api/attendance/today');

        $response->assertStatus(200)
            ->assertJsonPath('data.has_attended', false);

        // Data penolakan tetap dikirim agar UI bisa menampilkan alasannya.
        $response->assertJsonPath('data.tugas_luar.status_verifikasi', 'ditolak');
        $response->assertJsonPath('data.tugas_luar.alasan_penolakan', 'Foto tidak membuktikan berada di lokasi tugas.');
    }
}
