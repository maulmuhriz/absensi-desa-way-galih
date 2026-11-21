import { useState, useEffect } from 'react';
import { Home, Clock, Bell, LogOut, Smartphone, CheckCircle, Menu } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Link, useLocation } from 'react-router-dom';

export default function AdminHeader({ onToggleMobileSidebar }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [currentTime, setCurrentTime] = useState('');
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showNotificationModal, setShowNotificationModal] = useState(false);

  // Live real-time clock in WIB (UTC+7)
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const timeStr = now.toLocaleTimeString('id-ID', {
        timeZone: 'Asia/Jakarta',
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
      setCurrentTime(timeStr);
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Determine breadcrumb current label
  const getPageTitle = () => {
    if (location.pathname === '/admin') return 'Dasbor Presensi';
    if (location.pathname.startsWith('/admin/pegawai')) return 'Kelola Pegawai & Whitelist';
    if (location.pathname.startsWith('/admin/verifikasi')) return 'Verifikasi Izin & Cuti';
    if (location.pathname.startsWith('/admin/laporan')) return 'Laporan & Audit Log';
    if (location.pathname.startsWith('/admin/pengaturan')) return 'Pengaturan Pejabat Desa';
    return 'Admin Presensi';
  };

  const displayName = user?.name || 'Sekretaris Desa';
  const displayRole = user?.jabatan || 'Pemerintah Desa Way Galih';

  return (
    <header className="sticky top-0 z-20 bg-white border-b border-slate-200 px-4 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between shadow-2xs">
      {/* Left: Hamburger & Breadcrumb */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Mobile Sidebar Hamburger Toggle */}
        <button
          type="button"
          onClick={onToggleMobileSidebar}
          className="lg:hidden p-2 -ml-1 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 cursor-pointer transition-colors"
          title="Buka Menu Dasbor"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Breadcrumb */}
        <div className="flex items-center gap-1.5 sm:gap-2 text-xs text-slate-500 font-medium">
          <Home className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="text-slate-300">/</span>
          <span className="hidden md:inline">Pemerintahan Desa Way Galih</span>
          <span className="hidden md:inline text-slate-300">/</span>
          <span className="text-slate-800 font-bold truncate max-w-[140px] sm:max-w-none">
            {getPageTitle()}
          </span>
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-2 sm:gap-4">
        {/* Live WIB Clock Pill (Hidden on mobile) */}
        <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-50 border border-slate-200 text-xs font-mono font-medium text-slate-700 shadow-2xs">
          <Clock className="w-3.5 h-3.5 text-emerald-600" />
          <span>WIB: {currentTime || '08:00:00'} WIB</span>
        </div>

        {/* Notification Bell */}
        <button
          type="button"
          onClick={() => setShowNotificationModal(true)}
          className="relative p-2 rounded-xl text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          title="Notifikasi Sistem"
        >
          <Bell className="w-4 h-4" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500 ring-2 ring-white"></span>
        </button>

        {/* Profile Pill & Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowProfileMenu(!showProfileMenu)}
            className="flex items-center gap-2 p-1 sm:p-1.5 sm:pr-2.5 rounded-full hover:bg-slate-100 transition-all cursor-pointer text-left"
          >
            <div className="text-right hidden md:block">
              <div className="text-xs font-bold text-slate-800 leading-tight">
                {displayName}
              </div>
              <div className="text-[10px] text-slate-400 font-medium leading-tight">
                {displayRole}
              </div>
            </div>
            {user?.avatar ? (
              <img
                src={user.avatar}
                alt={displayName}
                className="w-8 h-8 rounded-full object-cover ring-2 ring-emerald-500/30"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-[#004d2b] text-white flex items-center justify-center font-bold text-xs shadow-xs">
                {displayName.charAt(0)}
              </div>
            )}
          </button>

          {/* Profile Dropdown Menu */}
          {showProfileMenu && (
            <div className="absolute right-0 mt-2 w-60 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 z-30 animate-in fade-in slide-in-from-top-1 duration-150">
              <div className="px-4 py-2 border-b border-slate-100">
                <p className="text-xs font-bold text-slate-900">{displayName}</p>
                <p className="text-[11px] text-slate-500 truncate">{user?.email || 'admin@waygalih.desa.id'}</p>
                <span className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-800">
                  Administrator Presensi
                </span>
              </div>

              <Link
                to="/"
                onClick={() => setShowProfileMenu(false)}
                className="flex items-center gap-2.5 px-4 py-2.5 text-xs text-slate-700 hover:bg-slate-50 transition-colors"
              >
                <Smartphone className="w-4 h-4 text-emerald-600" />
                <span>Buka Mode Presensi Pegawai</span>
              </Link>

              <button
                type="button"
                onClick={() => {
                  setShowProfileMenu(false);
                  logout();
                }}
                className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs text-red-600 hover:bg-red-50 transition-colors cursor-pointer border-t border-slate-100 mt-1"
              >
                <LogOut className="w-4 h-4" />
                <span>Keluar dari Sesi</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Notifications Modal */}
      {showNotificationModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-sm">Notifikasi Dasbor</h3>
              <button
                onClick={() => setShowNotificationModal(false)}
                className="text-slate-400 hover:text-slate-600 text-lg leading-none cursor-pointer"
              >
                &times;
              </button>
            </div>
            <div className="space-y-3">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-start gap-3">
                <CheckCircle className="w-4 h-4 text-[#006338] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-slate-800">Sinkronisasi Geofence Aktif</p>
                  <p className="text-[11px] text-slate-600">Perimeter Balai Desa Way Galih terkoneksi (Radius 50m).</p>
                  <span className="text-[10px] text-slate-400 block mt-1">Hari ini, 07:00 WIB</span>
                </div>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-start gap-3">
                <Bell className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-slate-800">Pengajuan Izin Pegawai</p>
                  <p className="text-[11px] text-slate-600">Terdapat permohonan cuti pegawai yang membutuhkan verifikasi.</p>
                  <span className="text-[10px] text-slate-400 block mt-1">Hari ini, 08:15 WIB</span>
                </div>
              </div>
            </div>
            <button
              onClick={() => setShowNotificationModal(false)}
              className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl cursor-pointer transition-colors"
            >
              Tutup
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
