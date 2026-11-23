<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Cross-Origin Resource Sharing (CORS) Configuration
    |--------------------------------------------------------------------------
    |
    | Here you may configure your settings for cross-origin resource sharing
    | or "CORS". This determines what cross-origin operations may execute
    | in web browsers. You are free to adjust these settings as needed.
    |
    | To learn more: https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS
    |
    */

    'paths' => ['api/*', 'sanctum/csrf-cookie', 'storage/*'],

    'allowed_methods' => ['*'],

    /*
    | Origin yang diizinkan.
    |
    | PENTING: sebelumnya hanya localhost, sehingga frontend yang di-deploy
    | (Railway/Vercel) TIDAK mendapat header Access-Control-Allow-Origin.
    | Browser memblokir respons, frontend tidak menerima status code, lalu
    | menampilkan pesan default "Gagal melakukan autentikasi Google. Silakan
    | periksa koneksi Anda." — padahal penyebabnya CORS, bukan koneksi.
    |
    | Isi lewat env di produksi:
    |   FRONTEND_URL=https://domain-frontend-anda
    |   CORS_ALLOWED_ORIGINS=https://domain-lain,https://preview-xxx.vercel.app
    */
    'allowed_origins' => array_values(array_filter(array_unique(array_merge(
        [
            'http://localhost:5173',
            'http://127.0.0.1:5173',
            'http://localhost:3000',
            'http://localhost:4173',
            'https://absen-desa-waygalih.up.railway.app',
            'https://valiant-purpose-production-08631bcc.up.railway.app',
        ],
        // Origin tambahan (dipisah koma).
        array_map('trim', explode(',', (string) env('CORS_ALLOWED_ORIGINS', ''))),
        // Origin frontend utama.
        [env('FRONTEND_URL')],
        // Domain Railway/Vercel yang umum dipakai, agar tidak gagal hanya
        // karena env belum diisi. Pola dibatasi ke domain *.up.railway.app
        // dan *.vercel.app agar tidak membuka akses ke sembarang situs.
        array_map(
            fn ($o) => $o ?: null,
            [
                env('RAILWAY_PUBLIC_DOMAIN') ? 'https://' . env('RAILWAY_PUBLIC_DOMAIN') : null,
            ]
        )
    )))),

    /*
    | Pola origin untuk domain preview/deploy yang dinamis.
    | Hanya domain milik platform hosting yang dipakai proyek ini.
    */
    'allowed_origins_patterns' => [
        '#^https://[a-z0-9-]+\.up\.railway\.app$#',
        '#^https://[a-z0-9-]+\.vercel\.app$#',
        '#^https://[a-z0-9-]+\.netlify\.app$#',
    ],

    'allowed_headers' => ['*'],

    'exposed_headers' => [],

    'max_age' => 0,

    'supports_credentials' => true,

];
