<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     * Menambahkan kolom verifikasi penolakan manual tugas luar oleh admin
     * dengan nilai default 'disetujui' (auto-terima hadir di awal).
     */
    public function up(): void
    {
        Schema::table('absensi', function (Blueprint $table) {
            $table->enum('status_verifikasi', ['disetujui', 'ditolak'])->default('disetujui')->after('status');
            $table->text('alasan_penolakan')->nullable()->after('status_verifikasi');
            $table->foreignId('diverifikasi_oleh')->nullable()->constrained('users')->nullOnDelete()->after('alasan_penolakan');
            $table->timestamp('waktu_verifikasi')->nullable()->after('diverifikasi_oleh');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('absensi', function (Blueprint $table) {
            $table->dropForeign(['diverifikasi_oleh']);
            $table->dropColumn(['status_verifikasi', 'alasan_penolakan', 'diverifikasi_oleh', 'waktu_verifikasi']);
        });
    }
};
