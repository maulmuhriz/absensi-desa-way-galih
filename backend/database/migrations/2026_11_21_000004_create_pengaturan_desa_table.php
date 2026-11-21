<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Pengaturan pejabat desa (Kepala Desa & Sekretaris Desa) untuk
     * tanda tangan pada dokumen rekap PDF.
     *
     * Sebelumnya nama, jabatan, dan NIPD pada lembar tanda tangan PDF
     * di-hardcode di kode frontend. Saat Kades/Sekdes berganti, kode harus
     * diubah dan aplikasi di-deploy ulang. Sekarang bisa diedit dari dasbor
     * admin.
     *
     * Disimpan sebagai key-value agar mudah ditambah pejabat lain
     * (mis. Camat) tanpa migration baru.
     */
    public function up(): void
    {
        if (!Schema::hasTable('pengaturan_desa')) {
            Schema::create('pengaturan_desa', function (Blueprint $table) {
                $table->id();
                $table->string('kunci')->unique();
                $table->text('nilai')->nullable();
                $table->string('label')->nullable(); // keterangan untuk UI admin
                $table->timestamps();
            });
        }

        // Nilai awal diambil dari teks yang sebelumnya di-hardcode di PDF.
        $default = [
            ['kunci' => 'kades_nama', 'nilai' => '', 'label' => 'Nama Kepala Desa'],
            ['kunci' => 'kades_nipd', 'nilai' => '', 'label' => 'NIPD Kepala Desa'],
            ['kunci' => 'kades_jabatan', 'nilai' => 'Kepala Desa Way Galih', 'label' => 'Jabatan (baris tanda tangan)'],
            ['kunci' => 'sekdes_nama', 'nilai' => '', 'label' => 'Nama Sekretaris Desa'],
            ['kunci' => 'sekdes_nipd', 'nilai' => '', 'label' => 'NIPD Sekretaris Desa'],
            ['kunci' => 'sekdes_jabatan', 'nilai' => 'Sekretaris Desa Way Galih', 'label' => 'Jabatan (baris tanda tangan)'],
            ['kunci' => 'desa_nama', 'nilai' => 'Desa Way Galih', 'label' => 'Nama Desa'],
            ['kunci' => 'desa_kecamatan', 'nilai' => 'Kecamatan Tanjung Bintang', 'label' => 'Kecamatan'],
            ['kunci' => 'desa_kabupaten', 'nilai' => 'Kabupaten Lampung Selatan', 'label' => 'Kabupaten'],
        ];

        foreach ($default as $row) {
            DB::table('pengaturan_desa')->updateOrInsert(
                ['kunci' => $row['kunci']],
                array_merge($row, ['created_at' => now(), 'updated_at' => now()])
            );
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('pengaturan_desa');
    }
};
