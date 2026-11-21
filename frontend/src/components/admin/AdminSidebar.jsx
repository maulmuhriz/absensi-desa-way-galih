import { NavLink, Link } from 'react-router-dom';
import LogoDesa from '../ui/LogoDesa';
import {
  LayoutDashboard,
  Users,
  CheckSquare,
  FileSpreadsheet,
  Smartphone,
  ExternalLink,
  Settings,
  X,
} from 'lucide-react';

export default function AdminSidebar({ isOpen, onClose }) {
  const navItems = [
    {
      to: '/admin',
      end: true,
      label: 'Dasbor Utama',
      icon: LayoutDashboard,
    },
    {
      to: '/admin/pegawai',
      end: false,
      label: 'Kelola Pegawai & Whitelist',
      icon: Users,
    },
    {
      to: '/admin/verifikasi',
      end: false,
      label: 'Verifikasi Izin & Cuti',
      icon: CheckSquare,
    },
    {
      to: '/admin/laporan',
      end: false,
      label: 'Laporan & Audit Log',
      icon: FileSpreadsheet,
    },
    {
      to: '/admin/pengaturan',
      end: false,
      label: 'Pengaturan Pejabat Desa',
      icon: Settings,
    },
  ];

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs lg:hidden transition-opacity"
          aria-hidden="true"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] bg-[#004d2b] text-white flex flex-col shrink-0 border-r border-[#00381f] select-none transition-transform duration-300 ease-in-out lg:static lg:w-64 lg:min-h-screen lg:h-screen lg:sticky lg:top-0 lg:translate-x-0 ${
          isOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        {/* Brand & Village Name */}
        <div className="p-4 sm:p-5 border-b border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <LogoDesa className="w-9 h-10 sm:w-10 sm:h-11 shrink-0 drop-shadow-md brightness-110" />
            <div className="leading-tight">
              <h1 className="font-bold text-xs sm:text-sm tracking-wide text-white uppercase font-sans">
                KANTOR DESA
              </h1>
              <p className="text-[9px] sm:text-[10px] font-semibold text-emerald-300 tracking-wider uppercase mt-0.5">
                WAY GALIH • PRESENSI
              </p>
            </div>
          </div>

          {/* Close button on mobile */}
          <button
            type="button"
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg text-emerald-200 hover:text-white hover:bg-white/10 cursor-pointer"
            title="Tutup Menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Menu Section */}
        <div className="flex-1 py-5 px-3 space-y-6 overflow-y-auto">
          <div>
            <p className="text-[10px] font-bold text-emerald-200/60 uppercase tracking-widest px-3 mb-2.5 font-mono">
              MENU ADMINISTRASI
            </p>
            <nav className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => {
                      if (onClose) onClose();
                    }}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-all duration-150 ${
                        isActive
                          ? 'bg-white/15 text-white font-semibold shadow-xs ring-1 ring-white/20 backdrop-blur-xs'
                          : 'text-emerald-100/75 hover:bg-white/5 hover:text-white'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0 opacity-90" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>

          {/* Quick link to Employee Mobile App */}
          <div className="pt-4 border-t border-white/10">
            <p className="text-[10px] font-bold text-emerald-200/60 uppercase tracking-widest px-3 mb-2 font-mono">
              PORTAL APARATUR
            </p>
            <Link
              to="/"
              onClick={() => {
                if (onClose) onClose();
              }}
              className="flex items-center justify-between px-3 py-2.5 rounded-xl text-xs text-emerald-100/80 hover:bg-white/5 hover:text-white transition-all group"
            >
              <div className="flex items-center gap-3">
                <Smartphone className="w-4 h-4 text-emerald-300" />
                <span>Aplikasi Presensi Mobile</span>
              </div>
              <ExternalLink className="w-3.5 h-3.5 opacity-40 group-hover:opacity-100 transition-opacity" />
            </Link>
          </div>
        </div>

        {/* Bottom Footer Info */}
        <div className="p-4 border-t border-white/10 bg-[#004024] text-[11px] text-emerald-200/80">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span className="font-semibold text-white">Sistem Presensi V2.4</span>
          </div>
          <p className="text-[10px] text-emerald-300/70 mt-1 pl-4">
            Kec. Tanjung Bintang
          </p>
        </div>
      </aside>
    </>
  );
}
