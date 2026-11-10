import { useState } from 'react';
import { Link } from 'react-router-dom';
import LogoDesa from '../ui/LogoDesa';
import { Bell, LogOut, ShieldCheck, Mail, Briefcase, CheckCircle2, LayoutDashboard } from 'lucide-react';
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

  return (
    <>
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
        <div className="flex items-center gap-2">
          {/* Quick link to Admin Portal for Admins */}
          {isAdmin && (
            <Link
              to="/admin"
              className="px-2.5 py-1.5 rounded-xl bg-emerald-50 text-[#004d2b] border border-emerald-200 text-xs font-bold flex items-center gap-1.5 hover:bg-emerald-100 transition-colors"
              title="Masuk ke Dasbor Admin Presensi"
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Dasbor Admin</span>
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

          {/* User Profile Avatar */}
          <button
            type="button"
            onClick={() => setShowProfile(true)}
            className="relative cursor-pointer active:scale-95 transition-transform"
            title="Profil Pengguna"
          >
            <img
              src={
                user?.avatar ||
                'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
              }
              alt={user?.name || 'Profil Pegawai'}
              className="w-10 h-10 rounded-full object-cover ring-2 ring-[#006338]/30 shadow-xs"
            />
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
              <span className="text-[10px] text-slate-400 mt-1 block">Hari ini, 07:15 WIB</span>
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
              <span className="text-[10px] text-slate-400 mt-1 block">Kemarin, 14:00 WIB</span>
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
            <img
              src={
                user?.avatar ||
                'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
              }
              alt={user?.name}
              className="w-14 h-14 rounded-full object-cover ring-2 ring-[#006338]"
            />
            <div>
              <h4 className="text-base font-bold text-slate-900">{user?.name || 'Aparatur Desa'}</h4>
              <p className="text-xs text-slate-500 font-medium">
                {user?.roles?.[0] || 'Aparatur Desa'} • {user?.unitKerja || 'Pemerintah Desa Way Galih'}
              </p>
              <div className="flex items-center gap-1.5 mt-1.5">
                {(user?.roles || ['Pegawai']).map((role) => (
                  <span
                    key={role}
                    className="px-2 py-0.5 bg-emerald-100 text-[#006338] text-[10px] font-bold rounded-md"
                  >
                    {role}
                  </span>
                ))}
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
