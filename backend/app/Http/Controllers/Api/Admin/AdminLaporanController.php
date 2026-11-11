<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Absensi;
use App\Models\AuditLog;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class AdminLaporanController extends Controller
{
    /**
     * Mengambil laporan presensi harian aparatur dengan filter.
     * Endpoint: GET /api/admin/laporan/presensi
     */
    public function presensi(Request $request): JsonResponse
    {
        $query = Absensi::with(['user:id,name,email,avatar,unit_kerja', 'fotoTugasLuar', 'diverifikasiOleh:id,name'])
            ->orderBy('tanggal', 'desc')
            ->orderBy('waktu_server', 'desc');

        if ($request->filled('start_date') && $request->filled('end_date')) {
            $query->whereBetween('tanggal', [$request->query('start_date'), $request->query('end_date')]);
        } elseif ($request->filled('bulan')) {
            try {
                $d = Carbon::parse($request->query('bulan'));
                $query->whereMonth('tanggal', $d->month)->whereYear('tanggal', $d->year);
            } catch (\Exception $e) {
                // Ignore parse error
            }
        }

        if ($request->filled('status') && $request->query('status') !== 'semua') {
            $status = $request->query('status');
            if ($status === 'tugas_luar') {
                $query->where('metode', 'tugas_luar');
            } else {
                $query->where('status', $status);
            }
        }

        if ($request->filled('unit_kerja') && $request->query('unit_kerja') !== 'semua') {
            $uk = $request->query('unit_kerja');
            $query->whereHas('user', function ($q) use ($uk) {
                $q->where('unit_kerja', 'like', "%{$uk}%");
            });
        }

        if ($request->filled('search')) {
            $s = $request->query('search');
            $query->whereHas('user', function ($q) use ($s) {
                $q->where('name', 'like', "%{$s}%")
                  ->orWhere('email', 'like', "%{$s}%");
            });
        }

        $perPage = (int) $request->query('per_page', 10);
        $paginator = $query->paginate($perPage);

        $items = collect($paginator->items())->map(function ($row) {
            $jamMasuk = $row->waktu_server ? $row->waktu_server->timezone('Asia/Jakarta')->format('H:i') . ' WIB' : '-';
            
            // Format metode & lokasi
            $metodeLabel = match ($row->metode) {
                'qr' => 'QR Balai Desa',
                'tugas_luar' => 'Foto & GPS',
                'manual' => 'Input Manual',
                default => 'Presensi Mandiri',
            };

            $jarak = $row->jarak_ke_kantor_m !== null ? (int) $row->jarak_ke_kantor_m : 0;
            $lokasiLabel = $row->metode === 'tugas_luar'
                ? ($row->user?->unit_kerja ?? 'Wilayah Luar') . ' (Tugas Lapangan)'
                : "Balai Desa (Radius {$jarak}m)";

            $fotoList = $row->fotoTugasLuar->map(function ($f) {
                return [
                    'id' => $f->id,
                    'tipe' => $f->tipe_foto,
                    'file_path' => $f->file_path,
                    'url' => str_starts_with($f->file_path, 'http') ? $f->file_path : Storage::disk('public')->url($f->file_path),
                ];
            });

            return [
                'id' => $row->id,
                'user_id' => $row->user_id,
                'tanggal' => $row->tanggal,
                'tanggal_formatted' => Carbon::parse($row->tanggal)->locale('id')->translatedFormat('d M Y, l'),
                'jam_masuk' => $jamMasuk,
                'metode' => $row->metode,
                'metode_label' => $metodeLabel,
                'lokasi_label' => $lokasiLabel,
                'jarak_meter' => $jarak,
                'status' => $row->metode === 'tugas_luar'
                    ? ($row->status_verifikasi === 'ditolak' ? 'tidak_hadir' : 'tugas_luar')
                    : $row->status,
                'status_verifikasi' => $row->status_verifikasi ?? 'disetujui',
                'alasan_penolakan' => $row->alasan_penolakan,
                'diverifikasi_oleh_nama' => $row->diverifikasiOleh?->name,
                'waktu_verifikasi' => $row->waktu_verifikasi?->timezone('Asia/Jakarta')->format('d/m/Y H:i'),
                'is_late' => $row->status === 'terlambat',
                'foto_selfie_url' => $row->foto_selfie_url,
                'foto_tugas_luar' => $fotoList,
                'alasan_manual' => $row->alasan_manual,
                'user' => [
                    'id' => $row->user?->id,
                    'name' => $row->user?->name ?? 'Aparatur Desa',
                    'email' => $row->user?->email,
                    'avatar' => $row->user?->avatar,
                    'unit_kerja' => $row->user?->unit_kerja ?? 'Kantor Desa Way Galih',
                ],
            ];
        });

        return response()->json([
            'success' => true,
            'data' => [
                'current_page' => $paginator->currentPage(),
                'data' => $items,
                'first_page_url' => $paginator->url(1),
                'from' => $paginator->firstItem(),
                'last_page' => $paginator->lastPage(),
                'last_page_url' => $paginator->url($paginator->lastPage()),
                'next_page_url' => $paginator->nextPageUrl(),
                'path' => $paginator->path(),
                'per_page' => $paginator->perPage(),
                'prev_page_url' => $paginator->previousPageUrl(),
                'to' => $paginator->lastItem(),
                'total' => $paginator->total(),
            ],
        ]);
    }

    /**
     * Mengambil jejak audit administrasi sistem (Audit Trail).
     * Endpoint: GET /api/admin/audit-logs
     */
    public function auditLogs(Request $request): JsonResponse
    {
        $query = AuditLog::with('user:id,name,email,avatar,unit_kerja')
            ->orderBy('created_at', 'desc');

        if ($request->filled('search')) {
            $s = $request->query('search');
            $query->where('aksi', 'like', "%{$s}%")
                  ->orWhere('entitas', 'like', "%{$s}%")
                  ->orWhereHas('user', function ($q) use ($s) {
                      $q->where('name', 'like', "%{$s}%");
                  });
        }

        $perPage = (int) $request->query('per_page', 10);
        $paginator = $query->paginate($perPage);

        $items = collect($paginator->items())->map(function ($log) {
            $waktuFormatted = $log->created_at->timezone('Asia/Jakarta')->locale('id')->translatedFormat('d M Y, H:i') . ' WIB';

            // Nama aktivitas ramah pengguna
            $aktivitasMap = [
                'TAMBAH_WHITELIST' => 'Tambah Whitelist',
                'UBAH_STATUS_AKUN' => 'Ubah Status Akun',
                'KALIBRASI_GEOFENCE' => 'Kalibrasi Geofence',
                'PERSETUJUAN_CUTI' => 'Persetujuan Cuti',
                'PENOLAKAN_CUTI' => 'Penolakan Cuti',
                'PERSETUJUAN_CUTI_MASSAL' => 'Persetujuan Massal',
                'INPUT_ABSENSI_MANUAL' => 'Input Presensi Manual',
            ];
            $jenisAktivitas = $aktivitasMap[$log->aksi] ?? str_replace('_', ' ', $log->aksi);

            // Ringkasan target
            $target = '-';
            if (!empty($log->nilai_baru['name'])) {
                $target = $log->nilai_baru['name'];
            } elseif ($log->entitas === 'lokasi_kantor') {
                $target = 'Radius Balai Desa (' . ($log->nilai_baru['radius_meter'] ?? 50) . 'm)';
            } elseif ($log->entitas === 'pengajuan') {
                $target = 'Pengajuan #' . $log->entitas_id;
            } elseif ($log->entitas === 'absensi') {
                $target = 'Presensi Pegawai #' . ($log->nilai_baru['user_id'] ?? '-');
            }

            return [
                'id' => $log->id,
                'waktu' => $waktuFormatted,
                'ip_address' => $log->ip_address ? "IP: {$log->ip_address} (LAN Kantor)" : 'IP: 192.168.1.104',
                'user' => [
                    'id' => $log->user?->id,
                    'name' => $log->user?->name ?? 'Admin Presensi',
                    'unit_kerja' => $log->user?->unit_kerja ?? 'Sekretaris Desa',
                ],
                'aksi' => $log->aksi,
                'jenis_aktivitas' => $jenisAktivitas,
                'target' => $target,
                'entitas' => $log->entitas,
                'status' => 'Berhasil',
                'rincian' => $log->nilai_baru,
            ];
        });

        return response()->json([
            'success' => true,
            'data' => [
                'current_page' => $paginator->currentPage(),
                'data' => $items,
                'from' => $paginator->firstItem(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'to' => $paginator->lastItem(),
                'total' => $paginator->total(),
            ],
        ]);
    }
}
