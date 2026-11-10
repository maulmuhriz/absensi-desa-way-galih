# Pembagian Tugas Backend: Sistem Absensi Desa Way Galih

Dokumen ini berisi pembagian tugas pokok dan fungsi (tupoksi) serta daftar periksa (*checklist*) untuk 2 Backend Developer. Pembagian ini diselaraskan dengan arsitektur ERD Chen dan implementasi frontend yang sudah berjalan.

---

## BACKEND 1: Core Presensi, Geofencing GPS & Riwayat
> **Branch Git:** `feat/backend-attendance-core`  
> **Model Terkait:** `LokasiKantor`, `Absensi`, `FotoTugasLuar`, `PercobaanAbsensi`

### 1. Setup Models & Relasi Eloquent
- [x] Buat Model `LokasiKantor`
- [x] Buat Model `Absensi` (relasi ke `User`, `LokasiKantor`, `FotoTugasLuar`)
- [x] Buat Model `FotoTugasLuar` (relasi ke `Absensi`)
- [x] Buat Model `PercobaanAbsensi` (relasi ke `User`, `LokasiKantor`)

### 2. Service & Logika Bisnis
- [x] Buat Service Geofencing (Formula Haversine untuk kalkulasi jarak GPS meter dari koordinat kantor)
- [x] Validasi nilai QR Code kantor aktif
- [x] Logika penentuan status kehadiran (`hadir` vs `terlambat` berdasarkan `jam_masuk` + `toleransi_terlambat_menit`)
- [x] Pencegahan absensi ganda (maksimal 1 presensi QR dan 1 Tugas Luar per user per hari)

### 3. Endpoint Presensi QR Kantor
- [x] `POST /api/attendance/scan-qr`
  - [x] Validasi payload: `qr_code`, `latitude`, `longitude`, `akurasi_meter`
  - [x] Catat log ke tabel `percobaan_absensi` (status `berhasil` / `gagal` + alasan kegagalan)
  - [x] Catat data kehadiran berhasil ke tabel `absensi`

### 4. Endpoint Tugas Luar
- [x] `POST /api/attendance/tugas-luar`
  - [x] Validasi payload: `deskripsi`, file foto lampiran (`foto_kegiatan` / `surat_tugas`)
  - [x] Simpan file foto ke Laravel Storage (`storage/app/public/...`)
  - [x] Catat ke tabel `absensi` (metode `tugas_luar`, status `hadir`) dan `foto_tugas_luar`

### 5. Endpoint Status Hari Ini & Riwayat
- [x] `GET /api/attendance/today` (Cek status absensi user login hari ini: apakah sudah scan atau tugas luar)
- [x] `GET /api/attendance/history` (Ambil daftar presensi bulanan dengan filter `bulan` dan `tahun` untuk kalender riwayat)
- [x] `GET /api/office/active` (Data koordinat & radius kantor aktif untuk panduan peta di frontend)

---

##  BACKEND 2: Google Auth/RBAC, Pengajuan (Izin/Cuti) & API Admin
> **Branch Git:** `feat/backend-auth-and-pengajuan`  
> **Model Terkait:** `User`, `Role`, `Pengajuan`, `AuditLog`

### 1. Setup Models, Seeder & Relasi Eloquent
- [x] Perbarui Model `User` (tambahkan atribut baru & relasi `roles`, `pengajuan`, `absensi`)
- [x] Buat Model `Role` (relasi many-to-many ke `User` via `user_roles`)
- [x] Buat Model `Pengajuan` (relasi ke `User` pemohon & `User` pemroses)
- [x] Buat Model `AuditLog`
- [x] Buat Database Seeder (Roles: `Admin`, `Pegawai` + akun default kantor desa untuk testing lokal)

### 2. Autentikasi Google & RBAC
- [ ] `POST /api/auth/google-login`
  - [ ] Verifikasi token Google credential dari frontend
  - [ ] Cek whitelist email (hanya email terdaftar di database yang diizinkan masuk)
  - [ ] Generate token Laravel Sanctum
- [ ] `GET /api/auth/me` (Ambil data user aktif + list roles + jabatan)
- [ ] `POST /api/auth/logout` (Hapus/revoke token Sanctum)
- [ ] Buat Middleware Role (proteksi route khusus `Admin` dan `Pegawai`)

### 3. Modul Pengajuan Pegawai (Izin / Sakit / Cuti)
- [ ] `POST /api/pengajuan`
  - [ ] Validasi form: `jenis` (izin/sakit/cuti), `tanggal_mulai`, `tanggal_selesai`, `keterangan`, file `lampiran`
  - [ ] Simpan ke tabel `pengajuan` dengan status awal `menunggu`
- [ ] `GET /api/pengajuan/my` (Daftar riwayat pengajuan milik user yang sedang login)

### 4. API Khusus Admin (Persiapan Dashboard Admin)
- [ ] `GET /api/admin/pengajuan` (Daftar semua pengajuan pegawai dengan filter status)
- [ ] `PATCH /api/admin/pengajuan/{id}/status` (Aksi admin: Setujui / Tolak + catatan keputusan)
- [ ] `POST /api/admin/absensi/manual` (Input presensi manual jika pegawai mengalami kendala teknis)
- [ ] `GET /api/admin/dashboard-stats` (Statistik hari ini: total hadir, terlambat, izin, tugas luar)
- [ ] Helper / Listener pencatatan `audit_logs` untuk aksi penting admin
