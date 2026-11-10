<?php

namespace Database\Seeders;

use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // 1. Buat Roles
        $roleAdmin = Role::firstOrCreate(['nama' => 'Admin']);
        $rolePegawai = Role::firstOrCreate(['nama' => 'Pegawai']);

        // 2. Data Akun Default Kantor Desa Way Galih (Selaras dengan Frontend AuthContext MOCK)
        $users = [
            [
                'name' => 'Ohyul',
                'email' => 'kades@desawaygalih.id',
                'unit_kerja' => 'Kantor Desa Way Galih',
                'no_hp' => '081234567890',
                'status_akun' => 'Aktif',
                'avatar' => 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
                'roles' => [$roleAdmin->id, $rolePegawai->id],
            ],
            [
                'name' => 'Sekretaris Desa (Sekdes)',
                'email' => 'sekdes@desawaygalih.id',
                'unit_kerja' => 'Kantor Desa Way Galih',
                'no_hp' => '081234567891',
                'status_akun' => 'Aktif',
                'avatar' => 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
                'roles' => [$roleAdmin->id, $rolePegawai->id],
            ],
            [
                'name' => 'Budi Santoso',
                'email' => 'budi.santoso@desawaygalih.id',
                'unit_kerja' => 'Kantor Desa Way Galih',
                'no_hp' => '081234567892',
                'status_akun' => 'Aktif',
                'avatar' => 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
                'roles' => [$rolePegawai->id],
            ],
        ];

        foreach ($users as $userData) {
            $roleIds = $userData['roles'];
            unset($userData['roles']);

            $user = User::firstOrCreate(
                ['email' => $userData['email']],
                array_merge($userData, [
                    'password' => Hash::make('password123'),
                    'email_verified_at' => now(),
                ])
            );

            if (!empty($roleIds)) {
                $user->roles()->syncWithoutDetaching($roleIds);
            }
        }

        // 3. Lokasi Kantor Balai Desa Way Galih (Sesuai Bagian 2 Dokumen Integrasi)
        \App\Models\LokasiKantor::firstOrCreate(
            ['qr_code_value' => 'WAY-GALIH-PRESENSI-2026'],
            [
                'nama' => 'Kantor Desa Way Galih',
                'latitude' => -5.37210200,
                'longitude' => 105.32891100,
                'radius_meter' => 5000,
                'jam_masuk' => '08:00:00',
                'jam_pulang' => '16:00:00',
                'toleransi_terlambat_menit' => 15,
                'is_active' => true,
            ]
        );
    }
}
