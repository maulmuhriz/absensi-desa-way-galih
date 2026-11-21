<?php

namespace Tests\Feature;

use App\Models\Role;
use App\Models\User;
use App\Services\CloudinaryService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Tests\TestCase;

/**
 * Regresi penamaan berkas lampiran.
 *
 * Sebelumnya nama berkas menjadi acak (mis. "nvntxuptdzhe6uysm...") karena
 * Cloudinary diberi kewenangan membuat public_id sendiri, dan frontend hanya
 * menampilkan potongan terakhir URL. Operator tidak bisa membedakan berkas.
 *
 * Sekarang nama berkas harus deskriptif dan deterministik, mengikuti pola
 * <jenis>_<nama-pegawai>_<tanggal>, mis. "izin_budi-santoso_2026-11-24".
 */
class LampiranNamaBerkasTest extends TestCase
{
    use RefreshDatabase;

    protected User $pegawai;

    protected function setUp(): void
    {
        parent::setUp();

        Role::firstOrCreate(['nama' => 'Pegawai']);
        $this->pegawai = User::factory()->create([
            'name' => 'Budi Santoso, S.Kom.',
            'email' => 'budi@desawaygalih.id',
            'status_akun' => 'Aktif',
        ]);
        $this->pegawai->roles()->attach(Role::firstOrCreate(['nama' => 'Pegawai']));
    }

    /**
     * slugNamaBerkas menghasilkan nama yang aman & deskriptif.
     */
    public function test_slug_nama_berkas_dibuat_deskriptif(): void
    {
        $slug = CloudinaryService::slugNamaBerkas('Budi Santoso, S.Kom.');

        $this->assertSame('budi-santoso-s-kom', $slug);
        $this->assertMatchesRegularExpression('/^[a-z0-9-]+$/', $slug);
        $this->assertStringNotContainsString(' ', $slug);
        $this->assertStringNotContainsString(',', $slug);
        $this->assertStringNotContainsString('.', $slug);
    }

    public function test_slug_aman_untuk_karakter_khusus_dan_emoji(): void
    {
        $this->assertSame('kepala-dusun-i', CloudinaryService::slugNamaBerkas('Kepala Dusun I'));
        $this->assertSame('siti-aminah', CloudinaryService::slugNamaBerkas('  Siti   Aminah  '));
        // Karakter non-ASCII dibuang, tidak boleh menyisakan tanda hubung berlebih.
        $this->assertSame('budi', CloudinaryService::slugNamaBerkas('Budi 🙂'));
        $this->assertSame('', CloudinaryService::slugNamaBerkas('🙂'));
    }

    /**
     * Nama berkas lampiran pengajuan mengikuti pola <jenis>_<nama>_<tanggal>.
     */
    public function test_nama_berkas_pengajuan_memakai_jenis_dan_nama_pegawai(): void
    {
        $nama = CloudinaryService::namaBerkasLampiran(
            'izin',
            $this->pegawai->name,
            '2026-11-24',
            UploadedFile::fake()->image('surat.jpg')
        );

        $this->assertSame('izin_budi-santoso-s-kom_2026-11-24.jpg', $nama);
    }

    /**
     * Ekstensi diambil dari berkas asli, huruf kecil, dan default aman.
     */
    public function test_ekstensi_mengikuti_berkas_asli(): void
    {
        $this->assertSame(
            'pdf',
            CloudinaryService::ekstensiAman(UploadedFile::fake()->create('Surat Dokter.PDF', 10))
        );

        $this->assertSame(
            'jpg',
            CloudinaryService::ekstensiAman(UploadedFile::fake()->image('foto.JPEG'))
        );

        // Tanpa ekstensi -> fallback 'bin' agar tidak menghasilkan nama aneh.
        $this->assertSame(
            'bin',
            CloudinaryService::ekstensiAman(UploadedFile::fake()->create('tanpaekstensi', 10))
        );
    }

    /**
     * Endpoint pengajuan menyimpan nama berkas yang deskriptif,
     * bukan public_id acak dari Cloudinary.
     */
    public function test_pengajuan_menyimpan_nama_berkas_deskriptif(): void
    {
        config([
            'services.cloudinary.url' => null,
            'services.cloudinary.cloud_name' => null,
            'services.cloudinary.api_key' => null,
            'services.cloudinary.api_secret' => null,
        ]);

        $res = $this->actingAs($this->pegawai, 'sanctum')->postJson('/api/pengajuan', [
            'jenis' => 'izin',
            'tanggal_mulai' => '2026-11-24',
            'tanggal_selesai' => '2026-11-24',
            'keterangan' => 'Izin keperluan keluarga',
            'lampiran' => UploadedFile::fake()->image('foto.jpg'),
        ]);

        $res->assertStatus(201);

        $pengajuan = \App\Models\Pengajuan::first();
        $this->assertNotNull($pengajuan);

        $this->assertStringContainsString(
            'izin_',
            (string) $pengajuan->lampiran_nama,
            'Nama berkas harus memuat jenis izin.'
        );
        $this->assertStringContainsString(
            'budi-santoso',
            (string) $pengajuan->lampiran_nama,
            'Nama berkas harus memuat nama pegawai.'
        );
    }
}
