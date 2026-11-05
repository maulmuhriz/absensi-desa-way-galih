import Modal from './Modal';
import Button from './Button';
import { ShieldX, HelpCircle, RefreshCw } from 'lucide-react';

export default function WhitelistRejectionModal({ error, onClose, onContactSekdes }) {
  if (!error) return null;

  const isWhitelistError = error.type === 'WHITELIST_DENIED';
  const title = isWhitelistError ? 'Akses Ditolak: Belum Terdaftar' : 'Akun Dinonaktifkan';
  const subtitle = isWhitelistError
    ? 'Email Google belum tercantum dalam whitelist resmi'
    : 'Akses akun ditangguhkan oleh Administrator';

  return (
    <Modal isOpen={!!error} onClose={onClose} title={title} subtitle={subtitle}>
      <div className="space-y-4">
        {/* Rejection Icon & Message */}
        <div className="p-4 bg-red-50 border border-red-200/80 rounded-2xl flex flex-col items-center text-center">
          <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mb-2.5">
            <ShieldX className="w-6 h-6" />
          </div>
          <h4 className="text-sm font-bold text-red-950">
            {isWhitelistError ? 'Verifikasi Whitelist Gagal' : 'Status Akun Tidak Aktif'}
          </h4>
          <p className="text-xs text-red-700 mt-1 leading-relaxed">
            {error.message}
          </p>
          {error.email && (
            <span className="mt-2 px-2.5 py-1 bg-red-100/70 text-red-800 text-[11px] font-mono rounded-lg">
              {error.email}
            </span>
          )}
        </div>

        {/* PRD Rule Information */}
        <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl text-[11px] text-slate-600 leading-relaxed space-y-1">
          <p className="font-bold text-slate-800">Mengapa hal ini terjadi?</p>
          <p>
            Sesuai aturan keamanan Sistem Presensi Kantor Desa Way Galih (PRD Aturan Bisnis BR-01 s/d BR-04), hanya akun aparatur yang email Google-nya telah dimasukkan ke dalam daftar whitelist oleh Admin/Sekdes yang diizinkan masuk.
          </p>
        </div>

        {/* Actions */}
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
            Hubungi Operator / Sekdes
          </Button>

          <Button variant="outline" fullWidth icon={RefreshCw} onClick={onClose}>
            Gunakan Akun Google Lain
          </Button>
        </div>
      </div>
    </Modal>
  );
}

