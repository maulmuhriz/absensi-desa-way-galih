import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Send } from 'lucide-react';

export default function PengajuanPage() {
  const navigate = useNavigate();

  return (
    <div className="p-5 space-y-5">
      {/* Top Header */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate('/')}
          className="p-2 rounded-full hover:bg-slate-100 text-slate-700"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h2 className="text-lg font-bold text-slate-900">
          Pengajuan Izin & Cuti
        </h2>
      </div>

      <p className="text-xs text-slate-500">
        Pilih jenis pengajuan ketidakhadiran dan isi rentang waktu serta dokumen pendukung.
      </p>

      {/* Placeholder form */}
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-center">
        <p className="text-xs font-semibold text-slate-600">Formulir Pengajuan Izin & Cuti</p>
      </div>

      {/* Submit Button */}
      <button
        type="button"
        className="w-full flex items-center justify-center gap-2 py-3.5 bg-[#006338] text-white rounded-2xl font-bold text-sm shadow-md shadow-[#006338]/20"
      >
        <Send className="w-4 h-4" />
        <span>Kirim Pengajuan Ketidakhadiran</span>
      </button>
    </div>
  );
}

