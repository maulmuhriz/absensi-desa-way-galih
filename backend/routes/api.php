<?php

use App\Http\Controllers\Api\Admin\AdminDashboardController;
use App\Http\Controllers\Api\Admin\AdminPengajuanController;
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
Route::post('/auth/google', [AuthController::class, 'googleLogin']);
Route::post('/auth/google-login', [AuthController::class, 'googleLogin']);
Route::post('/auth/dev-login', [\App\Http\Controllers\Api\DevAuthController::class, 'devLogin']);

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
        Route::post('/scan-qr', [AttendanceController::class, 'scanQr']);
        Route::post('/tugas-luar', [AttendanceController::class, 'submitTugasLuar']);
        Route::get('/today', [AttendanceController::class, 'today']);
        Route::get('/history', [AttendanceController::class, 'history']);
    });

    // Lokasi Kantor Aktif (Peta & Geofencing)
    Route::get('/office/active', [OfficeController::class, 'active']);

    // Modul Pengajuan (Izin / Sakit / Cuti / Dinas Luar) - Pegawai
    Route::get('/pengajuan/my', [PengajuanController::class, 'myLeaves']);
    Route::post('/pengajuan', [PengajuanController::class, 'store']);

    /*
    |--------------------------------------------------------------------------
    | Khusus Admin (Protected by RoleMiddleware: Admin)
    |--------------------------------------------------------------------------
    */
    Route::middleware('role:Admin')->prefix('admin')->group(function () {
        // Statistik Dashboard Admin
        Route::get('/dashboard-stats', [AdminDashboardController::class, 'stats']);

        // Kelola & Review Pengajuan Pegawai
        Route::get('/pengajuan', [AdminPengajuanController::class, 'index']);
        Route::patch('/pengajuan/{id}/status', [AdminPengajuanController::class, 'updateStatus']);

        // Presensi Manual Admin
        Route::post('/absensi/manual', [AdminDashboardController::class, 'inputManual']);
    });
});
