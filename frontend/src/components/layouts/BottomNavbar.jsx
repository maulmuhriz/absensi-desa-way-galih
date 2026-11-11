import { useLocation, useNavigate } from 'react-router-dom';
import { Home, History } from 'lucide-react';

export default function BottomNavbar() {
  const location = useLocation();
  const navigate = useNavigate();

  // Route matches
  const isHomeActive =
    location.pathname === '/' ||
    location.pathname === '/scan' ||
    location.pathname === '/tugas-luar' ||
    location.pathname === '/pengajuan';

  const isHistoryActive = location.pathname === '/riwayat';

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 max-w-md mx-auto bg-white/95 backdrop-blur-md border-t border-slate-100 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] px-8 pt-2 pb-3 select-none">
      <div className="flex items-end justify-around relative">
        {/* Nav 1: Beranda / Halaman Utama Presensi */}
        <button
          type="button"
          onClick={() => navigate('/')}
          className="flex flex-col items-center justify-center group flex-1 py-1 transition-all cursor-pointer focus:outline-none"
        >
          {isHomeActive ? (
            <div className="flex flex-col items-center -mt-6">
              <div className="w-14 h-14 rounded-full bg-[#006338] text-white flex items-center justify-center shadow-lg shadow-[#006338]/30 transition-transform transform active:scale-90">
                <Home className="w-7 h-7 stroke-[2.2]" />
              </div>
              <span className="text-[11px] font-bold text-[#006338] mt-1 tracking-tight">
                Beranda
              </span>
            </div>
          ) : (
            <div className="flex flex-col items-center text-slate-400 hover:text-slate-700 transition-colors">
              <Home className="w-6 h-6 stroke-[1.8]" />
              <span className="text-[11px] font-semibold mt-1">
                Beranda
              </span>
            </div>
          )}
        </button>

        {/* Nav 2: Riwayat Presensi Masuk & Pengajuan */}
        <button
          type="button"
          onClick={() => navigate('/riwayat')}
          className="flex flex-col items-center justify-center group flex-1 py-1 transition-all cursor-pointer focus:outline-none"
        >
          {isHistoryActive ? (
            <div className="flex flex-col items-center -mt-6">
              <div className="w-14 h-14 rounded-full bg-[#006338] text-white flex items-center justify-center shadow-lg shadow-[#006338]/30 transition-transform transform active:scale-90">
                <History className="w-7 h-7 stroke-[2.2]" />
              </div>
              <span className="text-[11px] font-bold text-[#006338] mt-1 tracking-tight">
                Riwayat
              </span>
            </div>
          ) : (
            <div className="flex flex-col items-center text-slate-400 hover:text-slate-700 transition-colors">
              <History className="w-6 h-6 stroke-[1.8]" />
              <span className="text-[11px] font-semibold mt-1">
                Riwayat
              </span>
            </div>
          )}
        </button>
      </div>
    </nav>
  );
}
