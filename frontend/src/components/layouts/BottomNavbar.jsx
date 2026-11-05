import { useLocation, useNavigate } from 'react-router-dom';
import { Home, History } from 'lucide-react';

export default function BottomNavbar() {
  const location = useLocation();
  const navigate = useNavigate();

  const isHomeActive = location.pathname === '/' || location.pathname === '/scan' || location.pathname === '/tugas-luar' || location.pathname === '/pengajuan';
  const isHistoryActive = location.pathname === '/riwayat';

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 max-w-md mx-auto bg-white/95 backdrop-blur-md border-t border-slate-100 shadow-lg px-8 py-2">
      <div className="flex items-end justify-around relative">
        {/* Nav 1: Beranda / Absen */}
        <button
          onClick={() => navigate('/')}
          className="flex flex-col items-center justify-center group flex-1 py-1 transition-all"
        >
          {isHomeActive ? (
            <div className="flex flex-col items-center -mt-5">
              <div className="w-14 h-14 rounded-full bg-[#006338] text-white flex items-center justify-center shadow-md shadow-[#006338]/30 transition-transform transform active:scale-95">
                <Home className="w-7 h-7" />
              </div>
              <span className="text-xs font-bold text-[#006338] mt-1">
                Beranda
              </span>
            </div>
          ) : (
            <div className="flex flex-col items-center text-slate-500 hover:text-slate-800">
              <Home className="w-6 h-6 stroke-[2]" />
              <span className="text-xs font-semibold mt-1">
                Beranda
              </span>
            </div>
          )}
        </button>

        {/* Nav 2: Riwayat Presensi */}
        <button
          onClick={() => navigate('/riwayat')}
          className="flex flex-col items-center justify-center group flex-1 py-1 transition-all"
        >
          {isHistoryActive ? (
            <div className="flex flex-col items-center -mt-5">
              <div className="w-14 h-14 rounded-full bg-[#006338] text-white flex items-center justify-center shadow-md shadow-[#006338]/30 transition-transform transform active:scale-95">
                <History className="w-7 h-7" />
              </div>
              <span className="text-xs font-bold text-[#006338] mt-1">
                Riwayat
              </span>
            </div>
          ) : (
            <div className="flex flex-col items-center text-slate-500 hover:text-slate-800">
              <History className="w-6 h-6 stroke-[2]" />
              <span className="text-xs font-semibold mt-1">
                Riwayat
              </span>
            </div>
          )}
        </button>
      </div>
    </nav>
  );
}

