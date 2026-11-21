<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Konsolidasi "unit kerja" menjadi satu field "jabatan".
     *
     * Sebelumnya sistem punya dua kolom yang maknanya tumpang tindih:
     * - unit_kerja : selalu berisi "Kantor Desa Way Galih" (tidak informatif)
     * - jabatan    : berisi jabatan sebenarnya (Kepala Desa, Kaur, Kasi, dst)
     *
     * Kolom unit_kerja dihapus dan seluruh pemakaian dialihkan ke jabatan.
     *
     * Urutan operasi dijaga agar tidak ada data yang hilang:
     * 1. Pastikan kolom jabatan ada.
     * 2. Backfill jabatan dari unit_kerja HANYA jika jabatan masih kosong.
     * 3. Baru hapus kolom unit_kerja.
     */
    public function up(): void
    {
        // 1. Pastikan kolom jabatan tersedia.
        if (!Schema::hasColumn('users', 'jabatan')) {
            Schema::table('users', function (Blueprint $table) {
                $table->string('jabatan')->nullable()->after('google_id');
            });
        }

        // 2. Backfill: jika jabatan kosong tapi unit_kerja terisi, pindahkan nilainya.
        if (Schema::hasColumn('users', 'unit_kerja')) {
            DB::table('users')
                ->where(function ($q) {
                    $q->whereNull('jabatan')->orWhere('jabatan', '');
                })
                ->whereNotNull('unit_kerja')
                ->where('unit_kerja', '!=', '')
                ->update([
                    'jabatan' => DB::raw('unit_kerja'),
                ]);

            // 3. Hapus kolom unit_kerja yang sudah tidak dipakai.
            Schema::table('users', function (Blueprint $table) {
                $table->dropColumn('unit_kerja');
            });
        }
    }

    /**
     * Rollback: buat kembali kolom unit_kerja dan isi dari jabatan.
     */
    public function down(): void
    {
        if (!Schema::hasColumn('users', 'unit_kerja')) {
            Schema::table('users', function (Blueprint $table) {
                $table->string('unit_kerja')->nullable()->after('jabatan');
            });

            DB::table('users')->update([
                'unit_kerja' => DB::raw('jabatan'),
            ]);
        }
    }
};
