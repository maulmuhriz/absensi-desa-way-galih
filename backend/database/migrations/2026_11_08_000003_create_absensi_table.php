<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('absensi', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->foreignId('lokasi_kantor_id')->nullable()->constrained('lokasi_kantor')->nullOnDelete();
            $table->date('tanggal');
            $table->enum('metode', ['qr', 'tugas_luar', 'manual'])->default('qr');
            $table->enum('status', ['hadir', 'terlambat', 'tidak_hadir', 'tugas_luar'])->default('hadir');
            $table->timestamp('waktu_server');
            
            // Data Koordinat & GPS saat presensi
            $table->decimal('latitude', 10, 8)->nullable();
            $table->decimal('longitude', 11, 8)->nullable();
            $table->decimal('akurasi_meter', 8, 2)->nullable();
            $table->decimal('jarak_ke_kantor_m', 8, 2)->nullable();
            
            // Deskripsi / Keperluan tugas luar
            $table->text('deskripsi')->nullable();
            
            // Catatan koreksi / input manual oleh Admin
            $table->boolean('is_manual')->default(false);
            $table->foreignId('diinput_oleh')->nullable()->constrained('users')->nullOnDelete();
            $table->text('alasan_manual')->nullable();

            $table->timestamps();

            // Sesuai PRD/ERD: Maksimal 1 absensi QR & 1 Tugas Luar per user per hari
            $table->unique(['user_id', 'tanggal', 'metode']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('absensi');
    }
};
