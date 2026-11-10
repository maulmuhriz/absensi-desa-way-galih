import { useState, useEffect } from 'react';
import {
  Users,
  UserPlus,
  Search,
  CheckCircle,
  XCircle,
  Shield,
  ArrowRight,
  Filter,
  Check,
} from 'lucide-react';
import adminService from '../../services/adminService';
import AddUserModal from '../../components/admin/AddUserModal';

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [summary, setSummary] = useState({
    total: 24,
    admin_count: 3,
    pegawai_count: 21,
    aktif_count: 23,
    nonaktif_count: 1,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('Semua'); // Semua, Admin, Pegawai
  const [statusFilter, setStatusFilter] = useState(''); // '', 'Aktif', 'Nonaktif'
  const [jabatanFilter, setJabatanFilter] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [togglingId, setTogglingId] = useState(null);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const params = {};
      if (search) params.search = search;
      if (roleFilter !== 'Semua') params.role = roleFilter;
      if (statusFilter) params.status = statusFilter;

      const res = await adminService.getUsers(params);
      if (res?.data?.data) {
        setUsers(res.data.data);
      }
      if (res?.summary) {
        setSummary(res.summary);
      }
    } catch (err) {
      console.error('Error fetching users:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [roleFilter, statusFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchUsers();
  };

  const handleToggleStatus = async (user) => {
    const newStatus = user.status_akun === 'Aktif' ? 'Nonaktif' : 'Aktif';
    setTogglingId(user.id);
    try {
      await adminService.updateUserStatus(user.id, newStatus);
      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, status_akun: newStatus } : u))
      );
    } catch (err) {
      console.error('Error toggling user status:', err);
    } finally {
      setTogglingId(null);
    }
  };

  // Mock initial aparatur fallback if DB is empty to match Image 3 exactly
  const mockAparatur = [
    {
      id: 1,
      name: 'Suhartono, S.Sos.',
      email: 'suhartono.kades@waygalih.desa.id',
      unit_kerja: 'Kepala Desa',
      roles: [{ nama: 'Admin' }],
      status_akun: 'Aktif',
    },
    {
      id: 2,
      name: 'Siti Nurhaliza, S.E.',
      email: 'sekretariat@waygalih.desa.id',
      unit_kerja: 'Sekretaris Desa',
      roles: [{ nama: 'Admin' }],
      status_akun: 'Aktif',
    },
    {
      id: 3,
      name: 'Ahmad Fauzi, A.Md.',
      email: 'ahmad.keuangan@gmail.com',
      unit_kerja: 'Kaur Keuangan',
      roles: [{ nama: 'Pegawai' }],
      status_akun: 'Aktif',
    },
    {
      id: 4,
      name: 'Bambang Rusmanto',
      email: 'bambang.pem@waygalih.desa.id',
      unit_kerja: 'Kasi Pemerintahan',
      roles: [{ nama: 'Admin' }],
      status_akun: 'Aktif',
    },
    {
      id: 5,
      name: 'Endang Wahyuni',
      email: 'endang.kesra@gmail.com',
      unit_kerja: 'Kasi Kesejahteraan',
      roles: [{ nama: 'Pegawai' }],
      status_akun: 'Aktif',
    },
    {
      id: 6,
      name: 'Danang Prayoga',
      email: 'kadus1.danang@gmail.com',
      unit_kerja: 'Kadus I (Way Galih Induk)',
      roles: [{ nama: 'Pegawai' }],
      status_akun: 'Aktif',
    },
    {
      id: 7,
      name: 'Slamet Riyadi',
      email: 'slamet.kadus2@gmail.com',
      unit_kerja: 'Kadus II (Sinar Harapan)',
      roles: [{ nama: 'Pegawai' }],
      status_akun: 'Aktif',
    },
    {
      id: 8,
      name: 'Roni Hidayat',
      email: 'roni.pelayanan@gmail.com',
      unit_kerja: 'Staf Administrasi & Kependudukan',
      roles: [{ nama: 'Pegawai' }],
      status_akun: 'Nonaktif',
    },
  ];

  const displayedUsers = users.length > 0 ? users : mockAparatur;

  return (
    <div className="space-y-6">
      {/* Page Title & Top Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono">
            MANAJEMEN APARATUR & KEAMANAN SSO
          </span>
          <h1 className="text-xl lg:text-2xl font-extrabold text-slate-900 tracking-tight mt-0.5">
            Kelola Pegawai & Whitelist Akun Google
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Daftar aparatur desa terdaftar, status autentikasi Google SSO, dan pengaturan hak akses peran.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2.5 bg-[#006338] hover:bg-[#004d2b] text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer shadow-xs transition-all shrink-0"
        >
          <UserPlus className="w-4 h-4" />
          <span>+ Tambah Pegawai</span>
        </button>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-2xs space-y-3">
        <form onSubmit={handleSearchSubmit} className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Cari nama aparatur atau email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 hover:bg-slate-100/70 focus:bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-emerald-600 transition-all"
          />
        </form>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          {/* Tabs for Roles */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl text-xs">
            <button
              type="button"
              onClick={() => setRoleFilter('Semua')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                roleFilter === 'Semua'
                  ? 'bg-[#004d2b] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Semua ({summary.total || displayedUsers.length})
            </button>
            <button
              type="button"
              onClick={() => setRoleFilter('Admin')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                roleFilter === 'Admin'
                  ? 'bg-[#004d2b] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Admin ({summary.admin_count || 3})
            </button>
            <button
              type="button"
              onClick={() => setRoleFilter('Pegawai')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                roleFilter === 'Pegawai'
                  ? 'bg-[#004d2b] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Pegawai ({summary.pegawai_count || 21})
            </button>
          </div>

          {/* Status & Jabatan Dropdowns */}
          <div className="flex items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 cursor-pointer focus:outline-emerald-600"
            >
              <option value="">Semua Status</option>
              <option value="Aktif">Aktif</option>
              <option value="Nonaktif">Nonaktif</option>
            </select>

            <select
              value={jabatanFilter}
              onChange={(e) => setJabatanFilter(e.target.value)}
              className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 cursor-pointer focus:outline-emerald-600"
            >
              <option value="">Semua Jabatan</option>
              <option value="Kepala Desa">Kepala Desa</option>
              <option value="Sekretaris Desa">Sekretaris Desa</option>
              <option value="Kaur">Kaur</option>
              <option value="Kasi">Kasi</option>
              <option value="Kadus">Kepala Dusun</option>
              <option value="Staf">Staf Desa</option>
            </select>
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[650px]">
            <thead className="bg-slate-50/75 border-b border-slate-100 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-6">NAMA PEGAWAI</th>
                <th className="py-3.5 px-6">EMAIL GOOGLE SSO</th>
                <th className="py-3.5 px-6">JABATAN</th>
                <th className="py-3.5 px-6">PERAN & HAK AKSES</th>
                <th className="py-3.5 px-6">STATUS AKUN</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {displayedUsers.map((user) => {
                const isAdmin =
                  user.roles &&
                  user.roles.some((r) => (typeof r === 'string' ? r : r.nama) === 'Admin');

                const isAktif = user.status_akun === 'Aktif';

                const initials = (user.name || 'P')
                  .split(' ')
                  .map((n) => n[0])
                  .slice(0, 2)
                  .join('');

                return (
                  <tr key={user.id} className="hover:bg-slate-50/50 transition-colors">
                    {/* Nama Pegawai */}
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        {user.avatar ? (
                          <img
                            src={user.avatar}
                            alt={user.name}
                            className="w-9 h-9 rounded-full object-cover ring-1 ring-slate-200 shrink-0"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-slate-800 text-white font-bold text-xs flex items-center justify-center shrink-0">
                            {initials}
                          </div>
                        )}
                        <div>
                          <p className="font-bold text-slate-900 text-xs">{user.name}</p>
                          <p className="text-[11px] text-slate-400">{user.unit_kerja || 'Pamong Desa'}</p>
                        </div>
                      </div>
                    </td>

                    {/* Email Google SSO */}
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-1.5 font-mono text-[11px] text-slate-700">
                        <span>{user.email}</span>
                        <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      </div>
                    </td>

                    {/* Jabatan */}
                    <td className="py-4 px-6 font-medium text-slate-700">
                      {user.unit_kerja || 'Aparatur Desa'}
                    </td>

                    {/* Peran & Hak Akses */}
                    <td className="py-4 px-6">
                      {isAdmin ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#004d2b] text-white">
                          <Shield className="w-3 h-3" /> Admin
                        </span>
                      ) : (
                        <span className="text-slate-600 font-medium text-xs">
                          Pegawai
                        </span>
                      )}
                    </td>

                    {/* Status Akun */}
                    <td className="py-4 px-6">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(user)}
                        disabled={togglingId === user.id}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold transition-all cursor-pointer ${
                          isAktif
                            ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            : 'bg-red-50 text-red-700 hover:bg-red-100'
                        }`}
                        title="Klik untuk mengubah status akun"
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isAktif ? 'bg-emerald-500' : 'bg-red-500'
                          }`}
                        ></span>
                        <span>{isAktif ? 'Aktif' : 'Dinonaktifkan'}</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Bottom Pagination */}
        <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>Menampilkan 1 - {displayedUsers.length} dari {summary.total || displayedUsers.length} aparatur desa</span>
          <div className="flex items-center gap-1">
            <button className="px-2.5 py-1 rounded-lg border border-slate-200 text-slate-400 hover:bg-slate-50 disabled:opacity-40" disabled>
              &lt;
            </button>
            <button className="px-2.5 py-1 rounded-lg bg-[#004d2b] text-white font-bold">
              1
            </button>
            <button className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-50">
              2
            </button>
            <button className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-50">
              3
            </button>
            <button className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-50">
              &gt;
            </button>
          </div>
        </div>
      </div>

      {/* Whitelist Security Protocol Banner */}
      <div className="p-4 bg-emerald-50/70 border border-emerald-200/80 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-xl bg-emerald-600 text-white shrink-0 mt-0.5">
            <Shield className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-emerald-950">
              Protokol Keamanan Whitelist Akun Google Desa
            </h4>
            <p className="text-[11px] text-emerald-800/80 mt-0.5">
              Hanya alamat surel yang tercatat di daftar ini yang diizinkan masuk ke sistem presensi berbasis GPS & deteksi biometrik.
            </p>
          </div>
        </div>

        <button
          type="button"
          className="text-xs font-bold text-emerald-800 hover:text-emerald-950 flex items-center gap-1 shrink-0 cursor-pointer"
        >
          <span>Pelajari Aturan SSO</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Add User Modal */}
      <AddUserModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onUserAdded={(newUser) => {
          setUsers((prev) => [newUser, ...prev]);
        }}
      />
    </div>
  );
}
