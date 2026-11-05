import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLiveClock } from '../hooks/useLiveClock';
import { QrCode, Compass, CalendarCheck, Clock, Building2 } from 'lucide-react';

export default function HomePage() {
  const { user } = useAuth();
  const { timeString, dateString } = useLiveClock();
  const navigate = useNavigate();

  return (
    <div className="p-5 space-y-5">
      {/* Greeting & Time Card (Mockup Hal 12) */}
      <div className="bg-gradient-to-br from-emerald-50/60 to-slate-50 border border-emerald-100/60 rounded-3xl p-5 shadow-xs relative overflow-hidden">
        <div className="flex justify-between items-start">
          <div className="space-y-1">
            <h2 className="text-xl font-black text-slate-900 tracking-tight">
              Selamat Pagi, {user?.name || 'Pegawai'}!
            </h2>
            <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
              <Building2 className="w-3.5 h-3.5 text-[#006338]" />
              <span>{user?.jabatan || 'Aparatur Desa'} • {user?.unitKerja || 'Kantor Desa Way Galih'}</span>
            </div>
          </div>

          {/* Time & Date Display */}
          <div className="text-right">
            <div className="inline-flex items-center gap-1 bg-white/90 px-2.5 py-1 rounded-xl shadow-xs border border-slate-100 text-[#006338] font-bold text-xs">
              <Clock className="w-3.5 h-3.5" />
              <span>{timeString}</span>
            </div>
            <p className="text-[11px] font-semibold text-slate-500 mt-1.5">
              {dateString}
            </p>
          </div>
        </div>
      </div>

      {/* Presensi Hari Ini Box */}
      <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">Presensi Hari Ini</h3>
            <p className="text-xs text-slate-500">Jam Masuk: 07.30 - 08.00 WIB</p>
          </div>
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
            ● Belum Presensi
          </span>
        </div>

        {/* 3 Main Action Buttons */}
        <div className="space-y-3 pt-2">
          {/* 1. Scan QR */}
          <button
            onClick={() => navigate('/scan')}
            className="w-full flex items-center justify-center gap-3 py-3.5 px-4 bg-[#006338] hover:bg-[#004d2b] active:scale-98 text-white rounded-2xl font-bold text-sm shadow-md shadow-[#006338]/20 transition-all cursor-pointer"
          >
            <QrCode className="w-5 h-5" />
            <span>Pindai QR Code Masuk</span>
          </button>

          {/* 2. Tugas Luar Kantor */}
          <button
            onClick={() => navigate('/tugas-luar')}
            className="w-full flex items-center justify-center gap-3 py-3.5 px-4 bg-emerald-50/50 hover:bg-emerald-50 border border-emerald-200/80 active:scale-98 text-slate-800 rounded-2xl font-bold text-sm transition-all cursor-pointer"
          >
            <Compass className="w-5 h-5 text-[#006338]" />
            <span>Tugas Luar Kantor</span>
          </button>

          {/* 3. Pengajuan Cuti / Izin */}
          <button
            onClick={() => navigate('/pengajuan')}
            className="w-full flex items-center justify-center gap-3 py-3.5 px-4 bg-emerald-50/50 hover:bg-emerald-50 border border-emerald-200/80 active:scale-98 text-slate-800 rounded-2xl font-bold text-sm transition-all cursor-pointer"
          >
            <CalendarCheck className="w-5 h-5 text-[#006338]" />
            <span>Pengajuan Cuti & Izin</span>
          </button>
        </div>
      </div>
    </div>
  );
}

