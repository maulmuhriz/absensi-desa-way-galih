<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Menambahkan akun Admin awal ke whitelist.
     *
     * Dibuat sebagai migration (bukan seeder) agar otomatis dijalankan saat
     * deploy lewat `php artisan migrate --force`, sehingga admin bisa langsung
     * login tanpa perlu mengisi tabel secara manual.
     *
     * Sifat idempotent:
     * - Jika email sudah ada, data TIDAK ditimpa (nama/jabatan yang sudah
     *   diubah lewat dasbor tetap dipertahankan).
     * - Jika role Admin sudah terpasang, tidak ditambahkan dua kali.
     */
    public function up(): void
    {
        $email = 'admindesawaygalih@gmail.com';

        // 1. Pastikan role Admin tersedia.
        $roleAdminId = DB::table('roles')->where('nama', 'Admin')->value('id');

        if (!$roleAdminId) {
            $roleAdminId = DB::table('roles')->insertGetId([
                'nama' => 'Admin',
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        // 2. Pastikan role Pegawai juga ada (dipakai sebagai role dasar aparatur).
        $rolePegawaiId = DB::table('roles')->where('nama', 'Pegawai')->value('id');

        if (!$rolePegawaiId) {
            $rolePegawaiId = DB::table('roles')->insertGetId([
                'nama' => 'Pegawai',
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        // 3. Tambahkan user jika belum ada. Data yang sudah ada TIDAK ditimpa.
        $userId = DB::table('users')->where('email', $email)->value('id');

        if (!$userId) {
            $data = [
                'name' => 'Administrator Desa Way Galih',
                'email' => $email,
                'jabatan' => 'Administrator',
                'status_akun' => 'Aktif',
                'email_verified_at' => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ];

            // Kolom unit_kerja mungkin masih ada di database lama (sebelum
            // migrasi konsolidasi dijalankan). Isi hanya jika kolomnya ada,
            // karena kolom ini NOT NULL tanpa default di sebagian database.
            if (\Illuminate\Support\Facades\Schema::hasColumn('users', 'unit_kerja')) {
                $data['unit_kerja'] = 'Kantor Desa Way Galih';
            }

            $userId = DB::table('users')->insertGetId($data);
        }

        // 4. Pasang role Admin & Pegawai (tanpa duplikasi).
        foreach ([$roleAdminId, $rolePegawaiId] as $roleId) {
            $sudahAda = DB::table('user_roles')
                ->where('user_id', $userId)
                ->where('role_id', $roleId)
                ->exists();

            if (!$sudahAda) {
                DB::table('user_roles')->insert([
                    'user_id' => $userId,
                    'role_id' => $roleId,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        }
    }

    /**
     * Rollback: hapus akun admin awal ini.
     *
     * Catatan: hanya menghapus user dengan email tersebut; role Admin/Pegawai
     * dibiarkan karena mungkin dipakai user lain.
     */
    public function down(): void
    {
        $email = 'admindesawaygalih@gmail.com';

        $userId = DB::table('users')->where('email', $email)->value('id');

        if ($userId) {
            // Hapus relasi role lebih dulu (meski ada cascade, dibuat eksplisit).
            DB::table('user_roles')->where('user_id', $userId)->delete();
            DB::table('users')->where('id', $userId)->delete();
        }
    }
};
