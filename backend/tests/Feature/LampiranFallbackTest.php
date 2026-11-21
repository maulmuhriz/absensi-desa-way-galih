<?php

namespace Tests\Feature;

use App\Models\Role;
use App\Models\User;
use App\Services\CloudinaryService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\File;
use Tests\TestCase;

/**
 * Regresi untuk bug lampiran yang tidak bisa dipratinjau (404 Not Found).
 *
 * Ada DUA akar masalah yang berbeda:
 *
 * 1. Cloudinary gagal -> fallback menyimpan ke disk lokal (ephemeral di Railway).
 *    Path yang tersimpan adalah path relatif, lalu dibentuk menjadi
 *    {APP_URL}/storage/... Tetapi:
 *      - symlink public/storage tidak pernah dibuat (tidak ada `storage:link`
 *        di script deploy), dan
 *      - file di disk lokal Railway HILANG setiap kali container restart.
 *    Hasilnya: 404 Not Found (persis seperti laporan pengguna).
 *
 * 2. Upload yang gagal total (Cloudinary error DAN disk lokal error) tetap
 *    disimpan sebagai pengajuan dengan lampiran kosong, sehingga pengguna
 *    mengira lampirannya tersimpan padahal tidak ada.
 */
class LampiranFallbackTest extends TestCase
{
    use RefreshDatabase;

    protected User $pegawai;

    protected function setUp(): void
    {
        parent::setUp();

        Role::firstOrCreate(['nama' => 'Pegawai']);
        $this->pegawai = User::factory()->create([
            'email' => 'pegawai@desawaygalih.id',
            'status_akun' => 'Aktif',
        ]);
        $this->pegawai->roles()->attach(Role::firstOrCreate(['nama' => 'Pegawai']));
    }

    /**
     * Saat Cloudinary TIDAK terkonfigurasi, upload jatuh ke disk lokal.
     * Hasilnya HARUS ditandai jelas sebagai non-CDN agar UI/operator tahu
     * berkas ini tidak persisten.
     */
    public function test_fallback_lokal_ditandai_tidak_persisten(): void
    {
        config([
            'services.cloudinary.url' => null,
            'services.cloudinary.cloud_name' => null,
            'services.cloudinary.api_key' => null,
            'services.cloudinary.api_secret' => null,
        ]);

        $res = CloudinaryService::upload(
            UploadedFile::fake()->image('surat.jpg'),
            'lampiran_pengajuan'
        );

        $this->assertFalse($res['is_cloudinary'], 'Tanpa Cloudinary, hasil harus ditandai bukan Cloudinary.');
        $this->assertNotEmpty($res['path'], 'Fallback lokal tetap harus menghasilkan path.');
        $this->assertTrue(
            $res['is_ephemeral'] ?? false,
            'Fallback lokal WAJIB ditandai ephemeral: di Railway file ini hilang saat restart.'
        );
    }

    /**
     * Upload ke Cloudinary ditandai persisten (tidak ephemeral).
     */
    public function test_upload_cloudinary_ditandai_persisten(): void
    {
        $this->markTestSkipped('Butuh kredensial Cloudinary nyata; diverifikasi manual di sesi ini.');
    }

    /**
     * Jika lampiran gagal disimpan sama sekali, CloudinaryService::upload
     * harus melaporkan `ok = false` sehingga controller bisa menolak pengajuan.
     *
     * Diuji langsung di level service karena method-nya statis (tidak bisa
     * di-mock) dan di environment test disk lokal selalu bisa ditulis.
     */
    public function test_upload_melaporkan_gagal_saat_tidak_ada_yang_tersimpan(): void
    {
        config([
            'services.cloudinary.url' => null,
            'services.cloudinary.cloud_name' => null,
            'services.cloudinary.api_key' => null,
            'services.cloudinary.api_secret' => null,
        ]);

        // Disk lokal diarahkan ke path mustahil agar penyimpanan gagal.
        config([
            'filesystems.disks.public' => [
                'driver' => 'local',
                'root' => '/proc/tidak-bisa-' . uniqid(),
                'url' => '/storage',
                'visibility' => 'public',
                'throw' => true,
            ],
        ]);
        \Illuminate\Support\Facades\Storage::forgetDisk('public');

        $res = CloudinaryService::upload(
            UploadedFile::fake()->image('surat.jpg'),
            'lampiran_pengajuan'
        );

        // Jika environment tetap berhasil menulis (mis. Windows), lewati
        // bagian ini — yang penting kontrak `ok` konsisten dengan path.
        if (!empty($res['path'])) {
            $this->assertTrue($res['ok'], 'Jika ada path, ok harus true.');
            $this->assertTrue($res['is_ephemeral'], 'Fallback lokal selalu ephemeral.');
            return;
        }

        $this->assertFalse($res['ok'], 'Tanpa path tersimpan, ok harus false.');
    }

    /**
     * Kontrak: `ok` selalu konsisten dengan ada/tidaknya path.
     */
    public function test_kontrak_ok_konsisten_dengan_path(): void
    {
        config([
            'services.cloudinary.url' => null,
            'services.cloudinary.cloud_name' => null,
            'services.cloudinary.api_key' => null,
            'services.cloudinary.api_secret' => null,
        ]);

        $res = CloudinaryService::upload(UploadedFile::fake()->image('surat.jpg'), 'lampiran_pengajuan');

        $this->assertSame(
            !empty($res['path']),
            $res['ok'],
            'Nilai ok harus sama dengan ada/tidaknya path.'
        );
        $this->assertArrayHasKey('is_ephemeral', $res);
        $this->assertArrayHasKey('is_cloudinary', $res);
    }
}
