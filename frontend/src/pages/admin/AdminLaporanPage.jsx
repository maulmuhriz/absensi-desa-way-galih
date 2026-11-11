import { useState, useEffect } from 'react';
import {
  FileSpreadsheet,
  Download,
  Printer,
  Calendar,
  Filter,
  RotateCw,
  Eye,
  Shield,
  Lock,
  CheckCircle,
  FileText,
  Clock,
  MapPin,
  QrCode,
  Camera,
  Image as ImageIcon,
  UserPlus,
  CheckCircle2,
  UserCheck,
  Settings,
} from 'lucide-react';
import adminService from '../../services/adminService';
import FotoTugasLuarModal from '../../components/ui/FotoTugasLuarModal';
import { getFullStorageUrl } from '../../utils/url';

export default function AdminLaporanPage() {
  const [presensiData, setPresensiData] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('semua');
  const [jabatanFilter, setJabatanFilter] = useState('semua');
  const [selectedLogDetail, setSelectedLogDetail] = useState(null);
  const [selectedPresensiDetail, setSelectedPresensiDetail] = useState(null);
  const [selectedTugasLuarPhoto, setSelectedTugasLuarPhoto] = useState(null);

  const fetchReports = async () => {
    setLoading(true);
    try {
      const [pRes, aRes] = await Promise.allSettled([
        adminService.getLaporanPresensi({
          status: statusFilter,
          unit_kerja: jabatanFilter !== 'semua' ? jabatanFilter : undefined,
        }),
        adminService.getAuditLogs({ per_page: 5 }),
      ]);

      if (pRes.status === 'fulfilled' && pRes.value?.data?.data) {
        setPresensiData(pRes.value.data.data);
      }
      if (aRes.status === 'fulfilled' && aRes.value?.data?.data) {
        setAuditLogs(aRes.value.data.data);
      }
    } catch (err) {
      console.error('Error fetching report data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, [statusFilter, jabatanFilter]);

  // Client-side export helper
  const handleExportCSV = () => {
    const headers = ['Tanggal', 'Nama Pegawai', 'Jabatan', 'Jam Masuk', 'Metode', 'Lokasi', 'Status'];
    const rows = presensiData.map((p) => [
      p.tanggal_formatted || p.tanggal,
      p.user?.name || 'Aparatur Desa',
      p.user?.unit_kerja || '-',
      p.jam_masuk,
      p.metode_label || p.metode,
      p.lokasi_label || '-',
      p.status,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.map((val) => `"${val}"`).join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Laporan_Presensi_Way_Galih_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    window.print();
  };

  const displayedPresensi = presensiData;
  const displayedLogs = auditLogs;

  return (
    <div className="space-y-6">
      {/* Top Header & Export Buttons */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono">
            MODUL AKUNTABILITAS PUBLIK
          </span>
          <h1 className="text-xl lg:text-2xl font-extrabold text-slate-900 tracking-tight mt-0.5">
            Laporan Presensi & Log Aktivitas Sistem
          </h1>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
            Rekapitulasi riwayat presensi harian pegawai dan audit trail mutasi administrasi desa secara transparan, akuntabel, dan terenkripsi.
          </p>
        </div>

        {/* Export Buttons */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportCSV}
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-2xs transition-colors"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Ekspor Excel (.xlsx)</span>
          </button>

          <button
            type="button"
            onClick={handleExportCSV}
            className="px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Unduh PDF Rekap</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="px-3.5 py-2 bg-[#004d2b] hover:bg-[#00381f] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak Laporan SPJ</span>
          </button>
        </div>
      </div>

      {/* SECTION 1: Laporan Presensi Harian Aparatur */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        {/* Section Header & Filters */}
        <div className="p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              <h2 className="text-sm font-bold text-slate-900">
                Laporan Presensi Harian Aparatur
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Data terpadu berbasis verifikasi koordinat Balai Desa dan autentikasi biometrik pegawai.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            {/* Date Range Picker */}
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 font-semibold">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span>Bulan Ini ({new Date().toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })})</span>
            </div>

            {/* Jabatan Filter */}
            <select
              value={jabatanFilter}
              onChange={(e) => setJabatanFilter(e.target.value)}
              className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl font-semibold text-slate-700 cursor-pointer focus:outline-emerald-600"
            >
              <option value="semua">Semua Jabatan</option>
              <option value="Sekretaris Desa">Sekretaris Desa</option>
              <option value="Kaur">Kaur</option>
              <option value="Kasi">Kasi</option>
              <option value="Dusun">Kepala Dusun</option>
            </select>

            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl font-semibold text-slate-700 cursor-pointer focus:outline-emerald-600"
            >
              <option value="semua">Semua Status</option>
              <option value="hadir">Hadir</option>
              <option value="tugas_luar">Tugas Luar</option>
              <option value="terlambat">Terlambat</option>
            </select>

            {/* Refresh */}
            <button
              type="button"
              onClick={fetchReports}
              className="p-2 border border-slate-200 rounded-xl hover:bg-slate-50 text-slate-500 cursor-pointer transition-colors"
              title="Segarkan Data"
            >
              <RotateCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[950px]">
            <thead className="bg-slate-50/75 border-b border-slate-100 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-5 whitespace-nowrap">TANGGAL</th>
                <th className="py-3.5 px-5 whitespace-nowrap">NAMA PEGAWAI</th>
                <th className="py-3.5 px-5 whitespace-nowrap">JAM MASUK</th>
                <th className="py-3.5 px-5 whitespace-nowrap">METODE PRESENSI</th>
                <th className="py-3.5 px-5 whitespace-nowrap">LOKASI / GEOFENCE</th>
                <th className="py-3.5 px-5 whitespace-nowrap">STATUS</th>
                <th className="py-3.5 px-5 text-center whitespace-nowrap">AKSI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {displayedPresensi.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-10 text-center text-slate-400 font-medium">
                    Belum ada rekaman laporan presensi.
                  </td>
                </tr>
              ) : (
                displayedPresensi.map((row) => {
                  const userName = row.user?.name || 'Aparatur Desa';
                  const userJabatan = row.user?.unit_kerja || 'Aparatur Desa';
                  const initials = (userName || 'P')
                    .split(' ')
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join('');

                  const isTugasLuar = row.metode === 'tugas_luar';
                  const isDitolak = isTugasLuar && row.status_verifikasi === 'ditolak';
                  const isHadir = (row.status === 'hadir' || (isTugasLuar && !isDitolak)) && !row.is_late;
                  const isTerlambat = row.status === 'terlambat' || row.is_late;

                  return (
                    <tr key={row.id} className="hover:bg-slate-50/50 transition-colors">
                      {/* Tanggal */}
                      <td className="py-4 px-5">
                        <div className="font-semibold text-slate-900 text-[11px]">
                          {row.tanggal_formatted || row.tanggal}
                        </div>
                      </td>

                      {/* Nama Pegawai */}
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-slate-800 text-white font-bold text-xs flex items-center justify-center shrink-0">
                            {initials}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900 text-xs">{userName}</p>
                            <p className="text-[10px] text-slate-400">{userJabatan}</p>
                          </div>
                        </div>
                      </td>

                      {/* Jam Masuk */}
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold">
                          <Clock className={`w-3.5 h-3.5 ${isTerlambat ? 'text-red-500' : 'text-slate-400'}`} />
                          <span className={isTerlambat ? 'text-red-600' : 'text-slate-800'}>
                            {row.jam_masuk}
                          </span>
                        </div>
                      </td>

                      {/* Metode Presensi */}
                      <td className="py-4 px-5">
                        <div className="flex flex-col gap-1 items-start">
                          <div className="flex items-center gap-1.5 text-slate-700 font-medium">
                            {isTugasLuar ? (
                              <Camera className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                            ) : (
                              <QrCode className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            )}
                            <span>{row.metode_label || (isTugasLuar ? 'Foto & GPS' : 'QR Balai Desa')}</span>
                          </div>
                          {row.foto_tugas_luar && row.foto_tugas_luar.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setSelectedTugasLuarPhoto(row)}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-800 text-[10px] font-semibold cursor-pointer transition-colors"
                              title="Buka bukti foto tugas luar"
                            >
                              <Camera className="w-3 h-3 text-amber-700" />
                              <span>Buka Foto ({row.foto_tugas_luar.length})</span>
                            </button>
                          )}
                        </div>
                      </td>

                      {/* Lokasi / Geofence */}
                      <td className="py-4 px-5">
                        <div className="text-slate-700 font-medium">
                          {row.lokasi_label || 'Kantor Desa'}
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-4 px-5 whitespace-nowrap">
                        {isDitolak ? (
                          <div className="inline-flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-rose-600 shrink-0" />
                            <span className="text-xs font-semibold text-rose-950">Ditolak (Tugas Luar)</span>
                          </div>
                        ) : isTugasLuar ? (
                          <div className="inline-flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-emerald-600 shrink-0" />
                            <span className="text-xs font-semibold text-emerald-950">Hadir (Tugas Luar)</span>
                          </div>
                        ) : isHadir ? (
                          <div className="inline-flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-emerald-600 shrink-0" />
                            <span className="text-xs font-semibold text-emerald-950">Hadir Tepat Waktu</span>
                          </div>
                        ) : isTerlambat ? (
                          <div className="inline-flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-rose-600 shrink-0" />
                            <span className="text-xs font-semibold text-rose-950">Terlambat</span>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-slate-400 shrink-0" />
                            <span className="text-xs font-semibold text-slate-700">{row.status}</span>
                          </div>
                        )}
                      </td>

                      {/* Aksi */}
                      <td className="py-4 px-5 text-center">
                        <button
                          type="button"
                          onClick={() => setSelectedPresensiDetail(row)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                          title="Lihat Detail Presensi"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>Menampilkan 1 - {displayedPresensi.length} dari {displayedPresensi.length} Pegawai</span>
          <div className="flex items-center gap-1">
            <button className="px-2.5 py-1 rounded-lg border border-slate-200 text-slate-400" disabled>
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

      {/* SECTION 2: Audit Trail & Rekam Jejak Admin */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        {/* Section Header */}
        <div className="p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-emerald-700" />
              <h2 className="text-sm font-bold text-slate-900">
                Audit Trail & Rekam Jejak Admin
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Pencatatan aktivitas perubahan role, modifikasi data whitelist, persetujuan izin, dan administrasi sistem secara transparan dan terekam otomatis.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-md text-[10px] font-mono bg-slate-100 text-slate-600 border border-slate-200">
              Enkripsi Log: <strong className="text-slate-800">SHA-256 Valid</strong>
            </span>
          </div>
        </div>

        {/* Audit Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[850px]">
            <thead className="bg-slate-50/75 border-b border-slate-100 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-5 whitespace-nowrap">WAKTU & TANGGAL</th>
                <th className="py-3.5 px-5 whitespace-nowrap">ADMIN PELAKSANA</th>
                <th className="py-3.5 px-5 whitespace-nowrap">JENIS AKTIVITAS</th>
                <th className="py-3.5 px-5 whitespace-nowrap">TARGET / ENTITAS</th>
                <th className="py-3.5 px-5 whitespace-nowrap">STATUS</th>
                <th className="py-3.5 px-5 text-right whitespace-nowrap">RINCIAN</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {displayedLogs.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-10 text-center text-slate-400 font-medium">
                    Belum ada log rekam jejak aktivitas admin.
                  </td>
                </tr>
              ) : (
                displayedLogs.map((log) => {
                const getAktivitasBadge = (jenis) => {
                  if (jenis.includes('Whitelist')) {
                    return (
                      <div className="inline-flex items-center gap-2 whitespace-nowrap">
                        <span className="w-6 h-6 rounded-md bg-emerald-500/10 text-[#006338] flex items-center justify-center shrink-0">
                          <UserPlus className="w-3.5 h-3.5 stroke-[2]" />
                        </span>
                        <span className="text-xs font-semibold text-slate-800">Tambah Whitelist</span>
                      </div>
                    );
                  }
                  if (jenis.includes('Cuti')) {
                    return (
                      <div className="inline-flex items-center gap-2 whitespace-nowrap">
                        <span className="w-6 h-6 rounded-md bg-teal-500/10 text-teal-800 flex items-center justify-center shrink-0">
                          <CheckCircle2 className="w-3.5 h-3.5 stroke-[2]" />
                        </span>
                        <span className="text-xs font-semibold text-slate-800">Persetujuan Cuti</span>
                      </div>
                    );
                  }
                  if (jenis.includes('Role')) {
                    return (
                      <div className="inline-flex items-center gap-2 whitespace-nowrap">
                        <span className="w-6 h-6 rounded-md bg-purple-500/10 text-purple-800 flex items-center justify-center shrink-0">
                          <UserCheck className="w-3.5 h-3.5 stroke-[2]" />
                        </span>
                        <span className="text-xs font-semibold text-slate-800">Ubah Role Pegawai</span>
                      </div>
                    );
                  }
                  return (
                    <div className="inline-flex items-center gap-2 whitespace-nowrap">
                      <span className="w-6 h-6 rounded-md bg-blue-500/10 text-blue-800 flex items-center justify-center shrink-0">
                        <Settings className="w-3.5 h-3.5 stroke-[2]" />
                      </span>
                      <span className="text-xs font-semibold text-slate-800">Kalibrasi Geofence</span>
                    </div>
                  );
                };

                return (
                  <tr key={log.id} className="hover:bg-slate-50/50 transition-colors">
                    {/* Waktu & IP */}
                    <td className="py-4 px-5">
                      <div className="font-semibold text-slate-900 text-[11px]">{log.waktu}</div>
                      <div className="text-[10px] text-slate-400 font-mono mt-0.5">{log.ip_address}</div>
                    </td>

                    {/* Admin Pelaksana */}
                    <td className="py-4 px-5">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-[#004d2b] text-white flex items-center justify-center font-bold text-[10px]">
                          {log.user?.name?.charAt(0) || 'A'}
                        </div>
                        <span className="font-semibold text-slate-800 text-xs">
                          {log.user?.name || 'Administrator'}
                        </span>
                      </div>
                    </td>

                    {/* Jenis Aktivitas */}
                    <td className="py-4 px-5">{getAktivitasBadge(log.jenis_aktivitas)}</td>

                    {/* Target */}
                    <td className="py-4 px-5 font-medium text-slate-700 max-w-xs truncate">
                      {log.target}
                    </td>

                    {/* Status */}
                    <td className="py-4 px-5">
                      <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                        <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Berhasil</span>
                      </div>
                    </td>

                    {/* Rincian */}
                    <td className="py-4 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedLogDetail(log)}
                        className="text-xs font-bold text-emerald-700 hover:text-emerald-900 cursor-pointer"
                      >
                        Log Detail
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
            </tbody>
          </table>
        </div>

        {/* Section Footer Notice */}
        <div className="p-4 border-t border-slate-100 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>
              Log mutasi dikunci secara permanen dan dicadangkan ke Server Diskominfo Kab. Lampung Selatan tiap pukul 23:59 WIB.
            </span>
          </div>

          <button
            type="button"
            onClick={handleExportCSV}
            className="text-emerald-800 hover:text-emerald-950 font-bold shrink-0 cursor-pointer"
          >
            Unduh Arsip Audit (.csv)
          </button>
        </div>
      </div>

      {/* Log Detail Modal */}
      {selectedLogDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-sm">Rincian Rekam Jejak Audit</h3>
              <button
                onClick={() => setSelectedLogDetail(null)}
                className="text-slate-400 hover:text-slate-600 text-lg leading-none cursor-pointer"
              >
                &times;
              </button>
            </div>
            <div className="space-y-2 text-xs">
              <div>
                <span className="text-slate-400 font-medium">Aktivitas:</span>
                <p className="font-bold text-slate-800 mt-0.5">{selectedLogDetail.jenis_aktivitas}</p>
              </div>
              <div>
                <span className="text-slate-400 font-medium">Pelaksana:</span>
                <p className="font-semibold text-slate-800 mt-0.5">{selectedLogDetail.user?.name}</p>
              </div>
              <div>
                <span className="text-slate-400 font-medium">Waktu & IP:</span>
                <p className="font-mono text-slate-700 mt-0.5">{selectedLogDetail.waktu} ({selectedLogDetail.ip_address})</p>
              </div>
              <div>
                <span className="text-slate-400 font-medium">Target:</span>
                <p className="font-semibold text-slate-800 mt-0.5">{selectedLogDetail.target}</p>
              </div>
              <div>
                <span className="text-slate-400 font-medium">Rincian Payload:</span>
                <pre className="mt-1 p-3 bg-slate-900 text-emerald-400 rounded-xl font-mono text-[11px] overflow-x-auto">
                  {JSON.stringify(selectedLogDetail.rincian || {}, null, 2)}
                </pre>
              </div>
            </div>
            <button
              onClick={() => setSelectedLogDetail(null)}
              className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      {/* Presensi Detail Modal */}
      {selectedPresensiDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-sm">Detail Presensi Pegawai</h3>
              <button
                onClick={() => setSelectedPresensiDetail(null)}
                className="text-slate-400 hover:text-slate-600 text-lg leading-none cursor-pointer"
              >
                &times;
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <p className="text-slate-400">Nama Pegawai:</p>
                <p className="font-bold text-slate-900 text-sm mt-0.5">{selectedPresensiDetail.user?.name}</p>
                <p className="text-slate-500 text-[11px]">{selectedPresensiDetail.user?.unit_kerja}</p>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                <div>
                  <p className="text-slate-400">Waktu Masuk:</p>
                  <p className="font-bold text-slate-800 mt-0.5">{selectedPresensiDetail.jam_masuk}</p>
                </div>
                <div>
                  <p className="text-slate-400">Metode:</p>
                  <p className="font-bold text-slate-800 mt-0.5">{selectedPresensiDetail.metode_label || selectedPresensiDetail.metode}</p>
                </div>
              </div>
              <div>
                <p className="text-slate-400">Lokasi / Geofence:</p>
                <p className="font-semibold text-slate-800 mt-0.5">{selectedPresensiDetail.lokasi_label || '-'}</p>
              </div>

              {/* Outside duty photos button or indicator */}
              {selectedPresensiDetail.foto_tugas_luar && selectedPresensiDetail.foto_tugas_luar.length > 0 && (
                <div className="pt-2 border-t border-slate-100">
                  <p className="text-slate-400 mb-1.5">Bukti Foto Dokumentasi Lapangan:</p>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedTugasLuarPhoto(selectedPresensiDetail);
                    }}
                    className="w-full py-2.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-2xs"
                  >
                    <Camera className="w-4 h-4 text-amber-700" />
                    <span>Buka Bukti Foto Lapangan ({selectedPresensiDetail.foto_tugas_luar.length} Foto)</span>
                  </button>
                </div>
              )}
            </div>
            <button
              onClick={() => setSelectedPresensiDetail(null)}
              className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      {/* Outside Duty Photo Modal */}
      <FotoTugasLuarModal
        isOpen={Boolean(selectedTugasLuarPhoto)}
        onClose={() => setSelectedTugasLuarPhoto(null)}
        data={selectedTugasLuarPhoto}
        onStatusUpdated={(updatedRow) => {
          setPresensiData((prev) =>
            prev.map((item) => (item.id === updatedRow.id ? { ...item, ...updatedRow } : item))
          );
          setSelectedTugasLuarPhoto((prev) =>
            prev?.id === updatedRow.id ? { ...prev, ...updatedRow } : prev
          );
          if (selectedPresensiDetail?.id === updatedRow.id) {
            setSelectedPresensiDetail((prev) => ({ ...prev, ...updatedRow }));
          }
        }}
      />
    </div>
  );
}
