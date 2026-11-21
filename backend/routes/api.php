<?php

use App\Http\Controllers\Api\Admin\AdminDashboardController;
use App\Http\Controllers\Api\Admin\AdminLaporanController;
use App\Http\Controllers\Api\Admin\AdminPengajuanController;
use App\Http\Controllers\Api\Admin\AdminPengaturanController;
use App\Http\Controllers\Api\Admin\AdminUserController;
use App\Http\Controllers\Api\AttendanceController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\OfficeController;
use App\Http\Controllers\Api\PengajuanController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Public Routes
|--------------------------------------------------------------------------
*/
Route::get('/health', function () {
    return response()->json([
        'success' => true,
        'message' => 'Laravel API berjalan',
        'application' => 'Sistem Absensi Desa Way Galih',
    ]);
});

// Google Authentication (mendukung endpoint /auth/google dan alias /auth/google-login)
Route::post('/auth/google', [AuthController::class, 'googleLogin'])->middleware('throttle:auth');
Route::post('/auth/google-login', [AuthController::class, 'googleLogin'])->middleware('throttle:auth');

/*
|--------------------------------------------------------------------------
| Protected Routes (Sanctum Authenticated)
|--------------------------------------------------------------------------
*/
Route::middleware('auth:sanctum')->group(function () {
    // Current User Profile & Logout
    Route::get('/user', [AuthController::class, 'me']);
    Route::get('/auth/me', [AuthController::class, 'me']);
    Route::post('/auth/logout', [AuthController::class, 'logout']);

    // Modul Presensi & Kehadiran (Core Attendance)
    Route::prefix('attendance')->group(function () {
        Route::post('/scan-qr', [AttendanceController::class, 'scanQr'])->middleware('throttle:attendance');
        Route::post('/tugas-luar', [AttendanceController::class, 'submitTugasLuar'])->middleware('throttle:attendance');
        Route::get('/today', [AttendanceController::class, 'today']);
        Route::get('/history', [AttendanceController::class, 'history']);
    });

    // Lokasi Kantor Aktif (Peta & Geofencing)
    Route::get('/office/active', [OfficeController::class, 'active']);

    // Pengaturan Pejabat Desa (dipakai untuk kop & tanda tangan PDF rekap).
    // Bisa dibaca semua pegawai karena PDF dibuat di sisi klien.
    Route::get('/pengaturan-desa', function () {
        return response()->json([
            'success' => true,
            'data' => \App\Models\PengaturanDesa::pejabat(),
        ]);
    });

    // Modul Pengajuan (Izin / Sakit / Cuti / Dinas Luar) - Pegawai
    Route::get('/pengajuan/my', [PengajuanController::class, 'myLeaves']);
    Route::post('/pengajuan', [PengajuanController::class, 'store']);

    /*
    |--------------------------------------------------------------------------
    | Khusus Admin (Protected by RoleMiddleware: Admin)
    |--------------------------------------------------------------------------
    */
    Route::middleware('role:Admin')->prefix('admin')->group(function () {
        // Dasbor Utama & Pengaturan Kantor
        Route::get('/dashboard-stats', [AdminDashboardController::class, 'stats']);
        Route::get('/today-presensi', [AdminDashboardController::class, 'todayPresensi']);
        Route::patch('/office-settings', [AdminDashboardController::class, 'updateOfficeSettings']);
        Route::post('/absensi/manual', [AdminDashboardController::class, 'inputManual']);
        Route::patch('/absensi/{id}/verifikasi-tugas-luar', [AdminDashboardController::class, 'verifikasiTugasLuar']);

        // Kelola Pegawai & Whitelist Akun Google SSO
        Route::get('/users', [AdminUserController::class, 'index']);
        Route::post('/users', [AdminUserController::class, 'store']);
        Route::patch('/users/{id}/status', [AdminUserController::class, 'updateStatus']);
        Route::delete('/users/{id}', [AdminUserController::class, 'destroy']);

        // Verifikasi Izin & Cuti Pegawai
        Route::get('/pengajuan', [AdminPengajuanController::class, 'index']);
        Route::patch('/pengajuan/{id}/status', [AdminPengajuanController::class, 'updateStatus']);
        Route::post('/pengajuan/bulk-approve', [AdminPengajuanController::class, 'bulkApprove']);

        // Laporan & Audit Log
        Route::get('/laporan/presensi', [AdminLaporanController::class, 'presensi']);
        Route::get('/audit-logs', [AdminLaporanController::class, 'auditLogs']);

        // Pengaturan Pejabat Desa (Kades/Sekdes untuk tanda tangan PDF)
        Route::get('/pengaturan-desa', [AdminPengaturanController::class, 'index']);
        Route::patch('/pengaturan-desa', [AdminPengaturanController::class, 'update']);
    });
});
