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
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import adminService from '../../services/adminService';
import AddUserModal from '../../components/admin/AddUserModal';
import { useToast } from '../../context/ToastContext';

export default function AdminUsersPage() {
  const { showToast } = useToast?.() || {};
  const [users, setUsers] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    admin_count: 0,
    pegawai_count: 0,
    aktif_count: 0,
    nonaktif_count: 0,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('Semua'); // Semua, Admin, Pegawai
  const [statusFilter, setStatusFilter] = useState(''); // '', 'Aktif', 'Nonaktif'
  const [showAddModal, setShowAddModal] = useState(false);
  const [togglingId, setTogglingId] = useState(null);
  const [userToDelete, setUserToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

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
      if (showToast) {
        showToast(`Status akun ${user.name} berhasil diubah jadi ${newStatus}`, 'success');
      }
    } catch (err) {
      console.error('Error toggling user status:', err);
      const msg = err.response?.data?.message || 'Gagal mengubah status akun.';
      if (showToast) showToast(msg, 'error');
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!userToDelete) return;
    setDeleting(true);
    try {
      const res = await adminService.deleteUser(userToDelete.id);
      const deletedId = userToDelete.id;
      const wasAktif = userToDelete.status_akun === 'Aktif';

      // 1. Update state list lokal
      setUsers((prev) => prev.filter((u) => u.id !== deletedId));

      // 2. Update summary statistiknya
      setSummary((prev) => ({
        ...prev,
        total: Math.max(0, (prev.total || 0) - 1),
        aktif_count: wasAktif ? Math.max(0, (prev.aktif_count || 0) - 1) : prev.aktif_count,
        nonaktif_count: !wasAktif ? Math.max(0, (prev.nonaktif_count || 0) - 1) : prev.nonaktif_count,
      }));

      // 3. Tampilkan pesan feedback sukses
      const successMsg = res?.message || `Akun ${userToDelete.name} berhasil dihapus dari whitelist.`;
      if (showToast) {
        showToast(successMsg, 'success');
      }

      // 4. Tutup modal
      setUserToDelete(null);
    } catch (err) {
      console.error('Error deleting user:', err);
      const errMsg = err.response?.data?.message || 'Gagal menghapus akun pegawai dari whitelist.';
      if (showToast) {
        showToast(errMsg, 'error');
      }
    } finally {
      setDeleting(false);
    }
  };

  const displayedUsers = users;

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
              Semua ({summary.total ?? displayedUsers.length})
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
              Admin ({summary.admin_count ?? 0})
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
              Pegawai ({summary.pegawai_count ?? 0})
            </button>
          </div>

          {/* Status Dropdown */}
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
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[700px]">
            <thead className="bg-slate-50/75 border-b border-slate-100 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-6 whitespace-nowrap">NAMA PEGAWAI</th>
                <th className="py-3.5 px-6 whitespace-nowrap">EMAIL GOOGLE SSO</th>
                <th className="py-3.5 px-6 whitespace-nowrap">PERAN & HAK AKSES</th>
                <th className="py-3.5 px-6 whitespace-nowrap">STATUS AKUN</th>
                <th className="py-3.5 px-6 whitespace-nowrap text-right">AKSI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {displayedUsers.length === 0 ? (
                <tr>
                  <td colSpan="5" className="py-10 text-center text-slate-400 font-medium">
                    Belum ada data pegawai yang terdaftar di whitelist.
                  </td>
                </tr>
              ) : (
                displayedUsers.map((user) => {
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
                            <p className="text-[11px] text-slate-500">{user.jabatan || 'Jabatan belum diisi'}</p>
                            {user.no_hp && <p className="text-[11px] text-slate-400">{user.no_hp}</p>}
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

                      {/* Peran & Hak Akses */}
                      <td className="py-4 px-6">
                        {isAdmin ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-bold bg-[#004d2b] text-white">
                            <Shield className="w-3 h-3" /> Admin
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-medium bg-slate-100 text-slate-700 border border-slate-200">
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
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-bold border transition-all cursor-pointer ${
                            isAktif
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                              : 'bg-red-50 text-red-800 border-red-200 hover:bg-red-100'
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

                      {/* Aksi Hapus */}
                      <td className="py-4 px-6 text-right">
                        <button
                          type="button"
                          onClick={() => setUserToDelete(user)}
                          className="inline-flex items-center justify-center p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                          title={`Hapus ${user.name} dari whitelist`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Bottom Status Footer */}
        <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>Menampilkan <strong>{displayedUsers.length}</strong> dari <strong>{summary.total ?? displayedUsers.length}</strong> aparatur desa</span>
          <span className="text-[11px] font-medium text-slate-400">Pemerintah Desa Way Galih</span>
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

      {/* Delete Confirmation Modal */}
      {userToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Hapus dari Whitelist?
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tindakan ini akan mencabut akses login akun ini.
                </p>
              </div>
            </div>

            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100 text-xs space-y-1">
              <p className="font-semibold text-slate-800">{userToDelete.name}</p>
              <p className="text-slate-500 font-mono text-[11px]">{userToDelete.email}</p>
              <p className="text-slate-400 text-[11px]">{userToDelete.unit_kerja || 'Kantor Desa Way Galih'}</p>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Apakah Anda yakin ingin menghapus akun pegawai ini dari sistem Whitelist Google SSO? Pegawai ini tidak akan dapat login ke aplikasi presensi.
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setUserToDelete(null)}
                disabled={deleting}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="px-4 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 disabled:opacity-50 rounded-xl transition-all shadow-xs cursor-pointer flex items-center gap-1.5"
              >
                {deleting ? 'Menghapus...' : 'Ya, Hapus Akun'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
