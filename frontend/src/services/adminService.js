import api from './api';

export const adminService = {
  // Dasbor Utama
  async getDashboardStats() {
    const res = await api.get('/admin/dashboard-stats');
    return res.data;
  },

  async getTodayPresensi() {
    const res = await api.get('/admin/today-presensi');
    return res.data;
  },

  async updateOfficeSettings(data) {
    const res = await api.patch('/admin/office-settings', data);
    return res.data;
  },

  // Kelola Pegawai & Whitelist
  async getUsers(params = {}) {
    const res = await api.get('/admin/users', { params });
    return res.data;
  },

  async addUser(data) {
    const res = await api.post('/admin/users', data);
    return res.data;
  },

  async updateUserStatus(id, status_akun) {
    const res = await api.patch(`/admin/users/${id}/status`, { status_akun });
    return res.data;
  },

  async deleteUser(id) {
    const res = await api.delete(`/admin/users/${id}`);
    return res.data;
  },

  // Verifikasi Izin & Cuti
  async getPengajuan(params = {}) {
    const res = await api.get('/admin/pengajuan', { params });
    return res.data;
  },

  async updatePengajuanStatus(id, status, catatan_keputusan = '') {
    const res = await api.patch(`/admin/pengajuan/${id}/status`, {
      status,
      catatan_keputusan,
    });
    return res.data;
  },

  async bulkApprovePengajuan(ids = null) {
    const res = await api.post('/admin/pengajuan/bulk-approve', { ids });
    return res.data;
  },

  // Laporan & Audit Log
  async getLaporanPresensi(params = {}) {
    const res = await api.get('/admin/laporan/presensi', { params });
    return res.data;
  },

  async getAuditLogs(params = {}) {
    const res = await api.get('/admin/audit-logs', { params });
    return res.data;
  },

  async verifikasiTugasLuar(id, data) {
    const res = await api.patch(`/admin/absensi/${id}/verifikasi-tugas-luar`, data);
    return res.data;
  },

  async inputManual(data) {
    const res = await api.post('/admin/absensi/manual', data);
    return res.data;
  },
};

export default adminService;
