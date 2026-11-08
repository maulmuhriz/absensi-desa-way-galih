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
        Schema::create('percobaan_absensi', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->foreignId('lokasi_kantor_id')->nullable()->constrained('lokasi_kantor')->nullOnDelete();
            $table->foreignId('absensi_id')->nullable()->constrained('absensi')->nullOnDelete();
            
            $table->string('metode')->default('qr');
            $table->enum('hasil', ['berhasil', 'gagal']);
            $table->string('alasan_gagal')->nullable(); // cth: Di luar radius, QR Code tidak valid, dll
            
            $table->decimal('latitude', 10, 8)->nullable();
            $table->decimal('longitude', 11, 8)->nullable();
            $table->decimal('akurasi_meter', 8, 2)->nullable();
            $table->decimal('jarak_m', 8, 2)->nullable();
            $table->boolean('is_anomali')->default(false); // Deteksi fake GPS / anomali
            $table->timestamp('waktu_server');
            
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('percobaan_absensi');
    }
};
