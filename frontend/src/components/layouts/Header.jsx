import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import LogoDesa from '../ui/LogoDesa';
import {
  Bell,
  Home,
  History,
  CalendarCheck,
  Compass,
  LayoutDashboard,
  ShieldCheck,
  CheckCircle2,
  Mail,
  Briefcase,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Modal from '../ui/Modal';
import Button from '../ui/Button';

export default function Header() {
  const { user, logout, hasRole } = useAuth();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfile, setShowProfile] = useState(false);

  const isAdmin =
    hasRole('Admin') ||
    (user?.roles && user.roles.some((r) => (typeof r === 'string' ? r : r.nama) === 'Admin'));

  const navLinks = [
    { to: '/', label: 'Beranda', icon: Home, end: true },
    { to: '/riwayat', label: 'Riwayat Presensi', icon: History },
    { to: '/pengajuan', label: 'Pengajuan Cuti', icon: CalendarCheck },
    { to: '/tugas-luar', label: 'Tugas Luar', icon: Compass },
  ];

  const firstRole = user?.roles?.[0]
    ? typeof user.roles[0] === 'string'
      ? user.roles[0]
      : user.roles[0].nama || user.roles[0].name || 'Aparatur'
    : 'Aparatur';

  return (
    <>
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md px-4 sm:px-6 py-3 border-b border-slate-100 flex items-center justify-between shadow-xs">
        {/* Brand & Village Name */}
        <Link to="/" className="flex items-center gap-3 shrink-0 group">
          <LogoDesa className="w-9 h-10 drop-shadow-xs transition-transform group-hover:scale-105" />
          <div>
            <h1 className="text-base font-bold text-slate-900 tracking-tight leading-tight">
              Desa Way Galih
            </h1>
            <p className="text-[11px] text-slate-500 font-medium">
              Kab. Lampung Selatan
            </p>
          </div>
        </Link>

        {/* Center Desktop Navigation Tabs (Hidden on mobile) */}
        <nav className="hidden md:flex items-center gap-1 bg-slate-100/80 p-1 rounded-2xl border border-slate-200/60 shadow-2xs">
          {navLinks.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    isActive
                      ? 'bg-[#006338] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                  }`
                }
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
          {isAdmin && (
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                `flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  isActive
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'text-emerald-800 hover:bg-emerald-50'
                }`
              }
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>Dasbor Admin</span>
            </NavLink>
          )}
        </nav>

        {/* Action Icons */}
        <div className="flex items-center gap-2.5">
          {/* Quick link to Admin Portal for Admins on Mobile */}
          {isAdmin && (
            <Link
              to="/admin"
              className="md:hidden px-2.5 py-1.5 rounded-xl bg-emerald-50 text-[#004d2b] border border-emerald-200 text-xs font-bold flex items-center gap-1.5 hover:bg-emerald-100 transition-colors"
              title="Masuk ke Dasbor Admin Presensi"
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Admin</span>
            </Link>
          )}

          {/* Notification Bell */}
          <button
            type="button"
            onClick={() => setShowNotifications(true)}
            className="relative p-2.5 rounded-full text-slate-600 hover:bg-slate-100 active:scale-95 transition-all cursor-pointer"
            title="Notifikasi"
          >
            <Bell className="w-5 h-5 stroke-[2]" />
            <span className="absolute top-2 right-2 w-2.5 h-2.5 bg-red-500 rounded-full ring-2 ring-white"></span>
          </button>

          {/* User Profile Avatar with Name on Desktop */}
          <button
            type="button"
            onClick={() => setShowProfile(true)}
            className="flex items-center gap-2.5 p-1 rounded-2xl hover:bg-slate-50 transition-colors cursor-pointer group"
            title="Profil Pengguna"
          >
            <div className="text-right hidden lg:block">
              <p className="text-xs font-bold text-slate-800 group-hover:text-slate-900 leading-tight">
                {user?.name || 'Aparatur Desa'}
              </p>
              <p className="text-[10px] text-slate-500 font-medium">
                {firstRole}
              </p>
            </div>
            {user?.avatar ? (
              <img
                src={user.avatar}
                alt={user?.name || 'Profil Pegawai'}
                className="w-9 h-9 rounded-full object-cover ring-2 ring-[#006338]/30 shadow-xs"
              />
            ) : (
              <div className="w-9 h-9 rounded-full bg-[#006338] text-white flex items-center justify-center font-bold text-xs shadow-xs ring-2 ring-[#006338]/30">
                {(user?.name || 'A').charAt(0)}
              </div>
            )}
          </button>
        </div>
      </header>

      {/* Notifications Modal */}
      <Modal
        isOpen={showNotifications}
        onClose={() => setShowNotifications(false)}
        title="Pemberitahuan"
        subtitle="Notifikasi aktivitas dan sistem presensi"
      >
        <div className="space-y-3">
          <div className="p-3.5 bg-emerald-50/60 rounded-2xl border border-emerald-100 flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-[#006338] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold text-slate-800">
                Pengingat Jam Masuk Kantor
              </p>
              <p className="text-[11px] text-slate-600 mt-0.5">
                Jam presensi masuk kantor dibuka pukul 07.30 - 08.00 WIB. Pastikan berada di area balai desa.
              </p>
              <span className="text-[10px] text-slate-400 mt-1 block">Sistem Otomatis Desa Way Galih</span>
            </div>
          </div>

          <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold text-slate-800">
                Akun Terverifikasi Whitelist
              </p>
              <p className="text-[11px] text-slate-600 mt-0.5">
                Email Anda terdaftar resmi dalam daftar aparatur Pemerintah Desa Way Galih.
              </p>
              <span className="text-[10px] text-slate-400 mt-1 block">Otoritas Sekdes Way Galih</span>
            </div>
          </div>
        </div>
      </Modal>

      {/* User Profile Modal */}
      <Modal
        isOpen={showProfile}
        onClose={() => setShowProfile(false)}
        title="Profil Pengguna"
        subtitle="Informasi akun aparatur desa"
      >
        <div className="space-y-5">
          {/* User Card */}
          <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100">
            {user?.avatar ? (
              <img
                src={user.avatar}
                alt={user?.name}
                className="w-14 h-14 rounded-full object-cover ring-2 ring-[#006338]"
              />
            ) : (
              <div className="w-14 h-14 rounded-full bg-[#006338] text-white flex items-center justify-center font-bold text-xl shadow-xs ring-2 ring-[#006338]">
                {(user?.name || 'A').charAt(0)}
              </div>
            )}
            <div>
              <h4 className="text-base font-bold text-slate-900">{user?.name || 'Aparatur Desa'}</h4>
              <p className="text-xs text-slate-500 font-medium">
                {firstRole} • {user?.unitKerja || 'Pemerintah Desa Way Galih'}
              </p>
              <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                {(Array.isArray(user?.roles) ? user.roles : ['Pegawai']).map((role, idx) => {
                  const roleLabel = typeof role === 'string' ? role : role?.nama || role?.name || 'Pegawai';
                  return (
                    <span
                      key={typeof role === 'string' ? role : role?.id || idx}
                      className="px-2 py-0.5 bg-emerald-100 text-[#006338] text-[10px] font-bold rounded-md"
                    >
                      {roleLabel}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Details */}
          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between p-3 bg-white border border-slate-100 rounded-xl">
              <span className="text-slate-500 flex items-center gap-2">
                <Mail className="w-4 h-4 text-slate-400" /> Email Google
              </span>
              <span className="font-semibold text-slate-800">{user?.email || 'ohyul@desawaygalih.id'}</span>
            </div>

            <div className="flex items-center justify-between p-3 bg-white border border-slate-100 rounded-xl">
              <span className="text-slate-500 flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-slate-400" /> Unit Penugasan
              </span>
              <span className="font-semibold text-slate-800">{user?.unitKerja || 'Kantor Desa Way Galih'}</span>
            </div>

            <div className="flex items-center justify-between p-3 bg-white border border-slate-100 rounded-xl">
              <span className="text-slate-500 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#006338]" /> Status Whitelist
              </span>
              <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                Aktif & Terdaftar
              </span>
            </div>
          </div>

          {/* Logout Action */}
          <Button
            variant="danger"
            fullWidth
            icon={LogOut}
            onClick={() => {
              setShowProfile(false);
              logout();
            }}
          >
            Keluar dari Sistem
          </Button>
        </div>
      </Modal>
    </>
  );
}
