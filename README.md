# Sistem Absensi Pegawai Kantor Desa Way Galih

Sistem informasi absensi pegawai berbasis web yang dikembangkan untuk membantu digitalisasi pencatatan kehadiran pegawai di Kantor Desa Way Galih. Sistem ini direncanakan mengintegrasikan QR Code dan verifikasi lokasi GPS untuk mendukung proses absensi yang lebih terstruktur.

## 📌 Tentang Proyek

Proyek ini bertujuan untuk mengurangi ketergantungan pada pencatatan absensi manual, mempermudah pengelolaan data kehadiran, serta mendukung administrasi pegawai kantor desa.

**Status:** Tahap pengembangan MVP (Minimum Viable Product).

### Tujuan

- Mendigitalisasi proses pencatatan kehadiran pegawai.
- Memverifikasi kehadiran menggunakan QR Code dan GPS.
- Mempermudah pengelolaan data pegawai.
- Mendukung pengajuan izin, sakit, cuti, dan perjalanan dinas.
- Menyediakan laporan kehadiran untuk kebutuhan administrasi.

## 🛠️ Teknologi

| Komponen | Teknologi |
|---|---|
| Frontend | React + Vite |
| Styling | Tailwind CSS |
| Bahasa frontend | JavaScript (JSX) |
| Backend | Laravel 13 |
| Bahasa backend | PHP |
| Database | PostgreSQL |
| API | REST API |
| Autentikasi | Laravel Sanctum (direncanakan) |
| Version control | Git dan GitHub |

## 📂 Struktur Proyek

```text
absensi-desa-way-galih/
├── backend/                 # Aplikasi Laravel dan API
│   ├── app/
│   │   ├── Http/
│   │   └── Models/
│   ├── database/
│   │   ├── migrations/
│   │   ├── factories/
│   │   └── seeders/
│   ├── routes/
│   │   ├── api.php
│   │   └── web.php
│   ├── config/
│   ├── tests/
│   ├── .env.example
│   └── composer.json
├── frontend/                # Aplikasi React
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
├── .gitignore
└── README.md
```

## ⚙️ Persyaratan

Pastikan perangkat pengembangan sudah memiliki:

- Git
- PHP yang memenuhi persyaratan Laravel 13
- Composer
- Node.js dan npm
- PostgreSQL

## 🚀 Instalasi dan Menjalankan Proyek

### 1. Clone repository

```bash
git clone https://github.com/maulmuhriz/absensi-desa-way-galih.git
cd absensi-desa-way-galih
```

Repository ini bersifat privat. Anggota tim harus memiliki akses GitHub yang sesuai.

### 2. Menyiapkan Backend Laravel

Masuk ke direktori backend:

```bash
cd backend
composer install
```

Buat file konfigurasi lokal:

```bash
cp .env.example .env
php artisan key:generate
```

Edit file `backend/.env` dan sesuaikan konfigurasi database PostgreSQL dengan database lokal masing-masing:

```dotenv
DB_CONNECTION=pgsql
DB_HOST=127.0.0.1
DB_PORT=5432
DB_DATABASE=absensi_desa
DB_USERNAME=absensi_app
DB_PASSWORD="password_database_lokal"
```

Ganti `password_database_lokal` dengan password PostgreSQL yang sudah dibuat di perangkat masing-masing. Jangan membagikan atau mengunggah file `.env`.

Pastikan database `absensi_desa` sudah dibuat. Kemudian jalankan migrasi:

```bash
php artisan migrate
```

Jalankan server backend:

```bash
php artisan serve
```

Secara default, backend dapat diakses melalui:

`http://127.0.0.1:8000`

### 3. Menyiapkan Frontend React

Buka terminal baru dari direktori utama proyek:

```bash
cd frontend
npm install
npm run dev
```

Vite akan menampilkan alamat pengembangan di terminal, biasanya:

`http://localhost:5173`

Jika port tersebut sedang digunakan, Vite dapat memilih port lain. Gunakan alamat yang ditampilkan oleh terminal.

### 4. Menguji Koneksi API

Pastikan server Laravel berjalan, kemudian buka:

`http://127.0.0.1:8000/api/health`

Endpoint ini digunakan untuk memeriksa status API dan mengembalikan respons JSON.

Buka alamat frontend yang ditampilkan Vite. Pada tahap pengembangan awal, halaman React menampilkan status koneksi ke backend.

## 🧩 Rencana Fitur MVP

Fitur berikut merupakan target pengembangan, bukan berarti semuanya sudah tersedia.

- [ ] Autentikasi dan pengelolaan sesi pengguna.
- [ ] Manajemen akun dan data pegawai.
- [ ] Hak akses Admin dan Pegawai.
- [ ] Absensi masuk menggunakan QR Code statis.
- [ ] Verifikasi lokasi GPS dengan radius yang ditentukan.
- [ ] Pengajuan izin, sakit, cuti, dan perjalanan dinas.
- [ ] Persetujuan pengajuan oleh pejabat berwenang.
- [ ] Dashboard dan rekapitulasi kehadiran.
- [ ] Laporan dan ekspor data.
- [ ] Pencatatan aktivitas penting sistem.

## 👥 Peran Pengguna

**Admin**
- Mengelola akun dan data pegawai.
- Memantau data kehadiran.
- Mengelola administrasi sesuai kewenangan.

**Pegawai**
- Mengakses akun masing-masing.
- Melakukan absensi sesuai ketentuan.
- Mengajukan izin, sakit, cuti, atau perjalanan dinas.
- Melihat informasi kehadiran pribadi.

Pembagian hak akses secara terperinci akan ditetapkan dalam spesifikasi kebutuhan sistem.

## 🔐 Keamanan dan Konfigurasi

- Jangan mengunggah file `.env` ke repository.
- Jangan menyimpan password, token, atau kredensial database di source code.
- Gunakan `.env.example` sebagai referensi konfigurasi tanpa rahasia.
- Terapkan validasi input dan otorisasi pada backend.
- Batasi akses endpoint berdasarkan autentikasi dan peran pengguna.
- Verifikasi lokasi dan status absensi di backend, bukan hanya di frontend.

## 🤝 Kontribusi Tim

1. Pastikan perubahan yang dikerjakan sesuai pembagian tugas.
2. Sinkronkan perubahan sebelum mulai bekerja:

   ```bash
   git pull origin main
   ```

3. Gunakan branch terpisah untuk pengembangan fitur:

   ```bash
   git switch -c feat/nama-fitur
   ```

4. Simpan perubahan dengan commit yang deskriptif:

   ```bash
   git add .
   git commit -m "feat: deskripsi fitur"
   ```

5. Push branch dan ajukan Pull Request untuk ditinjau sebelum digabungkan ke `main`.

Jangan langsung menggabungkan perubahan yang belum diuji ke branch utama.

## 📍 Status Pengembangan

Tahap awal yang sudah dilakukan:

- Inisialisasi proyek React dan Laravel.
- Konfigurasi Tailwind CSS.
- Konfigurasi koneksi PostgreSQL.
- Pembuatan migrasi awal Laravel.
- Pembuatan endpoint pemeriksaan kesehatan API.
- Pengujian komunikasi React dengan Laravel API.
- Inisialisasi repository GitHub.

Fitur bisnis utama masih dalam proses pengembangan.

---

Dikembangkan untuk mendukung digitalisasi administrasi dan kehadiran pegawai Kantor Desa Way Galih.
