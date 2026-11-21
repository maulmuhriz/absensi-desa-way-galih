<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Menyimpan nama berkas lampiran yang deskriptif.
     *
     * Sebelumnya UI hanya bisa menampilkan potongan terakhir URL Cloudinary,
     * yang berupa public_id acak (mis. "nvntxuptdzhe6uysm..."). Dengan kolom
     * ini, UI menampilkan nama yang informatif seperti
     * "izin_budi-santoso_2026-11-24.jpg".
     */
    public function up(): void
    {
        if (!Schema::hasColumn('pengajuan', 'lampiran_nama')) {
            Schema::table('pengajuan', function (Blueprint $table) {
                $table->string('lampiran_nama')->nullable()->after('lampiran_path');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('pengajuan', 'lampiran_nama')) {
            Schema::table('pengajuan', function (Blueprint $table) {
                $table->dropColumn('lampiran_nama');
            });
        }
    }
};
