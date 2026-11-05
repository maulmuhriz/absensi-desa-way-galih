import LogoDesa from '../ui/LogoDesa';
import { Bell } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function Header() {
  const { user } = useAuth();

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md px-5 py-3.5 border-b border-slate-100 flex items-center justify-between shadow-xs">
      {/* Brand & Village Name */}
      <div className="flex items-center gap-3">
        <LogoDesa className="w-10 h-11 drop-shadow-xs" />
        <div>
          <h1 className="text-base font-bold text-slate-900 tracking-tight leading-tight">
            Desa Way Galih
          </h1>
          <p className="text-xs text-slate-500 font-medium">
            Kab. Lampung Selatan
          </p>
        </div>
      </div>

      {/* Action Icons */}
      <div className="flex items-center gap-3">
        {/* Notification Bell */}
        <button
          type="button"
          className="relative p-2 rounded-full text-slate-600 hover:bg-slate-100 transition-colors"
          title="Notifikasi"
        >
          <Bell className="w-5 h-5" />
          <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-red-500 rounded-full ring-2 ring-white"></span>
        </button>

        {/* User Profile Avatar */}
        <div className="relative">
          <img
            src={
              user?.avatar ||
              'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
            }
            alt={user?.name || 'Profil Pegawai'}
            className="w-10 h-10 rounded-full object-cover ring-2 ring-[#006338]/30 shadow-xs"
          />
        </div>
      </div>
    </header>
  );
}

