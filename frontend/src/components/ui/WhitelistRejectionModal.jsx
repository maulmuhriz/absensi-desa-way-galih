import Modal from './Modal';
import Button from './Button';
import { ShieldX, HelpCircle, RefreshCw, AlertTriangle, Clock, ServerCrash } from 'lucide-react';

/**
 * Modal kegagalan login Google.
 *
 * Sebelumnya semua error selain WHITELIST_DENIED ditampilkan sebagai
 * "Akun Dinonaktifkan", termasuk ketika token Google tidak valid (401).
 * Sekarang judul, ikon, warna, dan saran tindakan mengikuti jenis error
 * yang sebenarnya agar tidak menyesatkan pengguna.
 */
const KONFIGURASI = {
  WHITELIST_DENIED: {
    judul: 'Akses Ditolak: Belum Terdaftar',
    subjudul: 'Email Google belum tercantum dalam whitelist resmi',
    label: 'Verifikasi Whitelist Gagal',
    ikon: ShieldX,
    nada: 'merah',
    saran:
      'Email yang Anda pakai belum terdaftar sebagai aparatur desa. Pastikan Anda masuk dengan email resmi yang sudah didaftarkan Operator Desa, atau hubungi Operator untuk didaftarkan.',
  },
  ACCOUNT_DISABLED: {
    judul: 'Akun Dinonaktifkan',
    subjudul: 'Akses akun ditangguhkan oleh Administrator',
    label: 'Status Akun Tidak Aktif',
    ikon: ShieldX,
    nada: 'merah',
    saran:
      'Akun Anda terdaftar tetapi sedang dinonaktifkan. Hubungi Administrator Desa untuk mengaktifkan kembali.',
  },
  INVALID_TOKEN: {
    judul: 'Sesi Google Tidak Valid',
    subjudul: 'Token autentikasi kedaluwarsa atau tidak sah',
    label: 'Gagal Verifikasi Token Google',
    ikon: AlertTriangle,
    nada: 'kuning',
    saran:
      'Sesi Google Anda sudah kedaluwarsa atau tidak valid. Coba masuk ulang, dan pastikan jam/tanggal di perangkat Anda benar.',
  },
  RATE_LIMITED: {
    judul: 'Terlalu Banyak Percobaan',
    subjudul: 'Demi keamanan, percobaan masuk dibatasi',
    label: 'Percobaan Masuk Dibatasi',
    ikon: Clock,
    nada: 'kuning',
    saran:
      'Anda sudah beberapa kali mencoba masuk dalam waktu singkat. Tunggu sekitar satu menit, lalu coba lagi.',
  },
  SERVER_ERROR: {
    judul: 'Server Tidak Dapat Memverifikasi',
    subjudul: 'Terjadi kendala di sisi server desa',
    label: 'Gagal Menghubungi Server Verifikasi',
    ikon: ServerCrash,
    nada: 'merah',
    saran:
      'Server gagal memverifikasi akun Anda. Ini bukan kesalahan akun. Coba lagi beberapa saat lagi; jika tetap gagal, hubungi Operator Desa.',
  },
  UNKNOWN: {
    judul: 'Gagal Masuk',
    subjudul: 'Autentikasi Google tidak berhasil',
    label: 'Autentikasi Gagal',
    ikon: AlertTriangle,
    nada: 'merah',
    saran:
      'Pastikan koneksi internet Anda stabil, lalu coba lagi. Jika masalah berlanjut, hubungi Operator Desa.',
  },
};

const NADA = {
  merah: {
    kotak: 'bg-red-50 border-red-200/80',
    ikonBg: 'bg-red-100 text-red-600',
    judul: 'text-red-950',
    teks: 'text-red-700',
    chip: 'bg-red-100/70 text-red-800',
  },
  kuning: {
    kotak: 'bg-amber-50 border-amber-200/80',
    ikonBg: 'bg-amber-100 text-amber-700',
    judul: 'text-amber-950',
    teks: 'text-amber-800',
    chip: 'bg-amber-100/70 text-amber-900',
  },
};

export default function WhitelistRejectionModal({ error, onClose, onContactSekdes }) {
  if (!error) return null;

  const cfg = KONFIGURASI[error.type] || KONFIGURASI.UNKNOWN;
  const nada = NADA[cfg.nada] || NADA.merah;
  const Ikon = cfg.ikon;

  return (
    <Modal isOpen={!!error} onClose={onClose} title={cfg.judul} subtitle={cfg.subjudul}>
      <div className="space-y-4">
        {/* Ikon & pesan utama */}
        <div className={`p-4 border rounded-2xl flex flex-col items-center text-center ${nada.kotak}`}>
          <div className={`w-12 h-12 rounded-full flex items-center justify-center mb-2.5 ${nada.ikonBg}`}>
            <Ikon className="w-6 h-6" />
          </div>
          <h4 className={`text-sm font-bold ${nada.judul}`}>{cfg.label}</h4>
          <p className={`text-xs mt-1 leading-relaxed ${nada.teks}`}>{error.message}</p>
          {error.email && (
            <span className={`mt-2 px-2.5 py-1 text-[11px] font-mono rounded-lg ${nada.chip}`}>
              {error.email}
            </span>
          )}
        </div>

        {/* Penjelasan & saran tindakan */}
        <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl text-[11px] text-slate-600 leading-relaxed space-y-1.5">
          <p className="font-bold text-slate-800">Apa yang bisa dilakukan?</p>
          <p>{cfg.saran}</p>
        </div>

        {/* Aksi */}
        <div className="space-y-2 pt-1">
          <Button
            variant="primary"
            fullWidth
            icon={HelpCircle}
            onClick={() => {
              onClose();
              if (onContactSekdes) onContactSekdes();
            }}
          >
            Hubungi Operator Desa
          </Button>

          <Button variant="outline" fullWidth icon={RefreshCw} onClick={onClose}>
            Coba Masuk Ulang dengan Akun Lain
          </Button>
        </div>
      </div>
    </Modal>
  );
}
