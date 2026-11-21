<?php

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->alias([
            'role' => \App\Http\Middleware\RoleMiddleware::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );
    })
    ->booted(function (): void {
        /*
        | Rate limiter untuk endpoint autentikasi.
        |
        | Sebelumnya /api/auth/google sama sekali tidak dibatasi, sehingga
        | penyerang bisa mencoba token/credential secara masif (brute force /
        | token spraying). Batas dihitung per alamat IP + email yang dicoba.
        */
        RateLimiter::for('auth', function (Request $request) {
            $email = (string) ($request->input('email') ?? '');

            return [
                Limit::perMinute(10)->by('auth-ip:'.$request->ip()),
                Limit::perMinute(5)->by('auth-email:'.$request->ip().'|'.$email),
            ];
        });

        // Pembatas umum untuk endpoint presensi agar tidak dibanjiri request.
        RateLimiter::for('attendance', function (Request $request) {
            return Limit::perMinute(30)->by('attendance:'.($request->user()?->id ?? $request->ip()));
        });
    })
    ->create();
