<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

/**
 * Memastikan akun admin awal (admindesawaygalih@gmail.com) benar-benar
 * dibuat oleh migration, memiliki role Admin, dan migration-nya idempotent.
 */
class AdminAwalWhitelistTest extends TestCase
{
    use RefreshDatabase;

    private const EMAIL = 'admindesawaygalih@gmail.com';

    public function test_migration_membuat_akun_admin_awal(): void
    {
        $user = User::where('email', self::EMAIL)->first();

        $this->assertNotNull($user, 'Akun admin awal harus dibuat oleh migration.');
        $this->assertSame('Aktif', $user->status_akun);
        $this->assertTrue($user->isAdmin(), 'Akun harus memiliki role Admin.');
    }

    public function test_akun_admin_awal_punya_role_admin_dan_pegawai(): void
    {
        $user = User::where('email', self::EMAIL)->firstOrFail();

        $roles = $user->roles->pluck('nama')->sort()->values()->toArray();

        $this->assertSame(['Admin', 'Pegawai'], $roles);
    }

    /**
     * Menjalankan migration dua kali tidak boleh membuat duplikat.
     */
    public function test_migration_idempotent(): void
    {
        $migration = require database_path('migrations/2026_11_21_000005_tambah_admin_awal_whitelist.php');

        $jumlahUserSebelum = DB::table('users')->where('email', self::EMAIL)->count();
        $user = User::where('email', self::EMAIL)->firstOrFail();
        $jumlahRoleSebelum = DB::table('user_roles')->where('user_id', $user->id)->count();

        // Jalankan ulang migration.
        $migration->up();

        $this->assertSame(
            $jumlahUserSebelum,
            DB::table('users')->where('email', self::EMAIL)->count(),
            'Menjalankan ulang migration tidak boleh menambah user duplikat.'
        );

        $this->assertSame(
            $jumlahRoleSebelum,
            DB::table('user_roles')->where('user_id', $user->id)->count(),
            'Menjalankan ulang migration tidak boleh menambah role duplikat.'
        );
    }

    /**
     * Jika data user sudah diubah admin (mis. nama diganti), migration ulang
     * tidak boleh menimpanya.
     */
    public function test_migration_tidak_menimpa_data_yang_sudah_diubah(): void
    {
        $user = User::where('email', self::EMAIL)->firstOrFail();
        $user->update(['name' => 'Nama Sudah Diubah Admin']);

        $migration = require database_path('migrations/2026_11_21_000005_tambah_admin_awal_whitelist.php');
        $migration->up();

        $this->assertSame(
            'Nama Sudah Diubah Admin',
            User::where('email', self::EMAIL)->value('name'),
            'Migration tidak boleh menimpa nama yang sudah diubah.'
        );
    }

    /**
     * Akun admin awal harus benar-benar bisa dipakai login (terdaftar di whitelist).
     */
    public function test_akun_terdaftar_sebagai_whitelist_aktif(): void
    {
        $this->assertDatabaseHas('users', [
            'email' => self::EMAIL,
            'status_akun' => 'Aktif',
        ]);
    }
}
