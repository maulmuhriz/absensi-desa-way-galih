import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Camera, Send } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function TugasLuarPage() {
  const navigate = useNavigate();
  const { user } = useAuth();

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
          Form Tugas Luar Kantor
        </h2>
      </div>

      {/* User Info Card */}
      <div className="bg-emerald-50/50 border border-emerald-100 rounded-2xl p-4">
        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">
          Absensi Tugas Luar Kantor
        </span>
        <h3 className="text-base font-bold text-slate-900 mt-0.5">{user?.name || 'Ohyul'}</h3>
        <p className="text-xs text-slate-500">{user?.jabatan || 'Kepala Desa'} • {user?.unitKerja || 'Pemdes Way Galih'}</p>
      </div>

      {/* 1. Foto Tampak Depan */}
      <div className="space-y-2">
        <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
          <Camera className="w-4 h-4 text-[#006338]" />
          <span>1. Foto Tampak Depan (Wajah)*</span>
        </label>
        <div className="border-2 border-dashed border-slate-200 rounded-2xl p-6 text-center bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer">
          <Camera className="w-8 h-8 text-slate-400 mx-auto mb-2" />
          <p className="text-xs font-bold text-slate-700">Buka Kamera Depan</p>
          <p className="text-[10px] text-slate-400 mt-1">Pastikan wajah tampak jelas di depan kamera</p>
        </div>
      </div>

      {/* 2. Foto Tampak Belakang */}
      <div className="space-y-2">
        <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
          <Camera className="w-4 h-4 text-[#006338]" />
          <span>2. Foto Tampak Belakang/Aktivitas*</span>
        </label>
        <div className="border-2 border-dashed border-slate-200 rounded-2xl p-6 text-center bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer">
          <Camera className="w-8 h-8 text-slate-400 mx-auto mb-2" />
          <p className="text-xs font-bold text-slate-700">Buka Kamera Belakang</p>
          <p className="text-[10px] text-slate-400 mt-1">Foto dari belakang atau situasi penugasan</p>
        </div>
      </div>

      {/* 3. Keterangan */}
      <div className="space-y-2">
        <label className="text-xs font-bold text-slate-800">
          3. Rincian & Keterangan Tugas Luar*
        </label>
        <textarea
          rows={3}
          placeholder="Tuliskan alasan penugasan / kegiatan dinas..."
          className="w-full text-xs p-3.5 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#006338]/30"
          maxLength={500}
        />
        <p className="text-[10px] text-slate-400 text-right">Maks. 500 Karakter</p>
      </div>

      {/* Submit Button */}
      <button
        type="button"
        className="w-full flex items-center justify-center gap-2 py-3.5 bg-[#006338] text-white rounded-2xl font-bold text-sm shadow-md shadow-[#006338]/20"
      >
        <Send className="w-4 h-4" />
        <span>Kirim Presensi Tugas Luar</span>
      </button>
    </div>
  );
}

