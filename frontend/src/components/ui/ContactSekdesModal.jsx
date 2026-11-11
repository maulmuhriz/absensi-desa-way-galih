import Modal from './Modal';
import Button from './Button';
import { Phone, Clock, MapPin, Mail, ShieldAlert } from 'lucide-react';

export default function ContactSekdesModal({ isOpen, onClose }) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Bantuan & Layanan Whitelist"
      subtitle="Pemerintah Desa Way Galih, Kab. Lampung Selatan"
    >
      <div className="space-y-4">
        {/* Important notice */}
        <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-slate-700 shrink-0 mt-0.5" />
          <div className="text-xs text-slate-700 leading-relaxed">
            <span className="font-bold text-slate-900">Ketentuan Whitelist:</span> Akun tidak dapat didaftarkan mandiri. Pendaftaran email Google hanya dilakukan oleh Operator Desa berdasarkan Surat Keputusan (SK) resmi aparatur desa.
          </div>
        </div>

        {/* Contact list */}
        <div className="space-y-2.5 text-xs">
          {/* Operator Desa */}
          <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-emerald-100 text-[#006338] flex items-center justify-center font-bold">
                <Phone className="w-4 h-4" />
              </div>
              <div>
                <p className="font-bold text-slate-800">Operator Desa Way Galih</p>
                <p className="text-[11px] text-slate-500 font-mono">+62 852-7988-0071 (WhatsApp)</p>
              </div>
            </div>
            <a
              href="https://wa.me/6285279880071?text=Halo%20Operator%20Desa%20Way%20Galih%2C%20saya%20aparatur%20desa%20ingin%20mendaftarkan%20email%20ke%20whitelist%20presensi."
              target="_blank"
              rel="noreferrer"
              className="px-3 py-1.5 bg-[#006338] text-white font-bold rounded-lg hover:bg-[#004d2b] transition-colors"
            >
              Hubungi
            </a>
          </div>

          {/* Email Kantor */}
          <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold shrink-0">
                <Mail className="w-4 h-4" />
              </div>
              <div>
                <p className="font-bold text-slate-800">Email Administrasi Desa</p>
                <p className="text-[11px] text-slate-500 font-mono">admindesawaygalih@gmail.com</p>
              </div>
            </div>
            <a
              href="mailto:admindesawaygalih@gmail.com?subject=Permohonan%20Whitelist%20Presensi%20Desa%20Way%20Galih"
              className="px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 font-bold rounded-lg transition-colors"
            >
              Email
            </a>
          </div>

          {/* Office hours */}
          <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center font-bold shrink-0">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <p className="font-bold text-slate-800">Jam Layanan Kantor</p>
              <p className="text-[11px] text-slate-500">Senin - Jumat: 08.00 - 15.30 WIB</p>
            </div>
          </div>

          {/* Location */}
          <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center font-bold shrink-0">
              <MapPin className="w-4 h-4" />
            </div>
            <div>
              <p className="font-bold text-slate-800">Balai Desa Way Galih</p>
              <p className="text-[11px] text-slate-500">Kec. Tanjung Bintang, Kab. Lampung Selatan</p>
            </div>
          </div>
        </div>

        <Button variant="outline" fullWidth onClick={onClose}>
          Tutup Bantuan
        </Button>
      </div>
    </Modal>
  );
}

