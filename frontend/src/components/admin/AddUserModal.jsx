import { useState } from 'react';
import { UserPlus, UserCheck, Shield, Smartphone, Mail, Phone, Briefcase } from 'lucide-react';
import adminService from '../../services/adminService';

const JABATAN_OPTIONS = [
  'Kepala Desa',
  'Sekretaris Desa',
  'Kaur Keuangan',
  'Kaur Tata Usaha & Umum',
  'Kaur Perencanaan',
  'Kasi Pemerintahan',
  'Kasi Kesejahteraan',
  'Kasi Pelayanan',
  'Kadus I (Way Galih Induk)',
  'Kadus II (Sinar Harapan)',
  'Kadus III',
  'Kadus IV',
  'Kadus V',
  'Staf IT & Data Desa',
  'Staf Administrasi & Kependudukan',
];

export default function AddUserModal({ isOpen, onClose, onUserAdded }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [jabatan, setJabatan] = useState('Kaur Tata Usaha & Umum');
  const [noHp, setNoHp] = useState('');
  const [role, setRole] = useState('Pegawai');
  const [deviceLock, setDeviceLock] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name || !email) {
      setError('Nama lengkap dan Email Google SSO wajib diisi.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const res = await adminService.addUser({
        name,
        email,
        unit_kerja: jabatan,
        no_hp: noHp,
        role,
        status_akun: 'Aktif',
      });
      if (onUserAdded) onUserAdded(res.data);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal mendaftarkan pegawai baru.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-100 overflow-hidden my-8">
        {/* Header */}
        <div className="p-6 border-b border-slate-100 flex items-start justify-between">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-50 text-[#004d2b] border border-emerald-100">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900">
                  Tambah Pegawai & Daftarkan Akun SSO
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                  WHITELIST BARU
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Tambahkan aparatur desa ke sistem presensi digital dan daftarkan email Google untuk whitelist autentikasi.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 text-xl font-medium leading-none cursor-pointer p-1"
          >
            &times;
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 text-red-700 text-xs rounded-xl border border-red-200">
              {error}
            </div>
          )}

          {/* Nama Lengkap & Gelar */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">Nama Lengkap & Gelar *</label>
            <input
              type="text"
              required
              placeholder="Contoh: Budi Santoso, S.Kom."
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-emerald-600"
            />
          </div>

          {/* Email SSO */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">Email Google SSO (Whitelist Akun) *</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="email"
                required
                placeholder="nama.aparatur@waygalih.desa.id atau @gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-emerald-600"
              />
            </div>
            <p className="text-[10px] text-slate-400">
              Hanya email ini yang diizinkan autentikasi via Google Sign-In di aplikasi mobile.
            </p>
          </div>

          {/* Jabatan & No HP */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Jabatan Pamong Desa *</label>
              <select
                value={jabatan}
                onChange={(e) => setJabatan(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-emerald-600"
              >
                {JABATAN_OPTIONS.map((jab) => (
                  <option key={jab} value={jab}>
                    {jab}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Nomor WhatsApp / HP</label>
              <div className="relative">
                <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="0812-3456-7890"
                  value={noHp}
                  onChange={(e) => setNoHp(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-emerald-600"
                />
              </div>
            </div>
          </div>

          {/* Role Cards */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-700">Peran & Otoritas Hak Akses *</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div
                onClick={() => setRole('Pegawai')}
                className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all ${
                  role === 'Pegawai'
                    ? 'border-emerald-600 bg-emerald-50/50 ring-1 ring-emerald-500'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <div className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                    role === 'Pegawai' ? 'border-emerald-600 bg-emerald-600' : 'border-slate-400'
                  }`}>
                    {role === 'Pegawai' && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                  </div>
                  <span className="text-xs font-bold text-slate-800">Pegawai Biasa</span>
                </div>
                <p className="text-[11px] text-slate-500 leading-tight pl-5">
                  Presensi mandiri GPS/QR dan pengajuan izin/cuti lewat aplikasi aparatur.
                </p>
              </div>

              <div
                onClick={() => setRole('Admin')}
                className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all ${
                  role === 'Admin'
                    ? 'border-emerald-600 bg-emerald-50/50 ring-1 ring-emerald-500'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <div className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                    role === 'Admin' ? 'border-emerald-600 bg-emerald-600' : 'border-slate-400'
                  }`}>
                    {role === 'Admin' && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                  </div>
                  <span className="text-xs font-bold text-slate-800">Admin Presensi</span>
                </div>
                <p className="text-[11px] text-slate-500 leading-tight pl-5">
                  Akses dasbor monitoring kantor, verifikasi izin aparatur, rekap & audit log.
                </p>
              </div>
            </div>
          </div>

          {/* Toggle Lock Device */}
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-slate-200 text-slate-600">
                <Smartphone className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-800">Kunci Perangkat Saat Login Pertama</p>
                <p className="text-[11px] text-slate-500">
                  Device ID smartphone akan otomatis terikat untuk proteksi manipulasi presensi & anti fake GPS.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setDeviceLock(!deviceLock)}
              className={`w-11 h-6 flex items-center rounded-full p-1 cursor-pointer transition-colors ${
                deviceLock ? 'bg-emerald-600 justify-end' : 'bg-slate-300 justify-start'
              }`}
            >
              <div className="w-4 h-4 rounded-full bg-white shadow-xs"></div>
            </button>
          </div>

          {/* Whitelist notice */}
          <div className="p-3 bg-emerald-50/70 border border-emerald-100 rounded-xl flex items-start gap-2.5 text-xs text-emerald-900">
            <Shield className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <p className="text-[11px] leading-relaxed text-emerald-800">
              Data pegawai akan langsung terhubung ke database whitelist presensi desa. Aparatur dapat segera login menggunakan akun Google tanpa menunggu approval tambahan.
            </p>
          </div>

          {/* Footer buttons */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-semibold text-slate-700 cursor-pointer transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 bg-[#006338] hover:bg-[#004d2b] text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs transition-all disabled:opacity-50"
            >
              <UserCheck className="w-4 h-4" />
              <span>{saving ? 'Mendaftarkan...' : 'Simpan & Daftarkan Pegawai'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
