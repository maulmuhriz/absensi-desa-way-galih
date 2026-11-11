import { useState, useEffect } from 'react';
import {
  CheckSquare,
  CheckCheck,
  Check,
  X,
  FileText,
  Search,
  Filter,
  Calendar,
  MapPin,
  RotateCcw,
  Shield,
  FileCheck,
  ExternalLink,
  Eye,
  HeartPulse,
  Compass,
} from 'lucide-react';
import adminService from '../../services/adminService';
import FilePreviewModal from '../../components/ui/FilePreviewModal';
import { getFullStorageUrl } from '../../utils/url';
import { formatRentangTanggal, hitungTotalHari } from '../../utils/date';

export default function AdminVerifikasiPage() {
  const [pengajuanList, setPengajuanList] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    menunggu: 0,
    disetujui: 0,
    ditolak: 0,
  });
  const [statusFilter, setStatusFilter] = useState('menunggu'); // 'semua', 'menunggu', 'disetujui', 'ditolak'
  const [jenisFilter, setJenisFilter] = useState('semua');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [bulkLoading, setBulkLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [previewFile, setPreviewFile] = useState(null);

  const fetchPengajuan = async () => {
    setLoading(true);
    try {
      const params = {};
      if (statusFilter !== 'semua') params.status = statusFilter;
      if (jenisFilter !== 'semua') params.jenis = jenisFilter;
      if (search) params.search = search;

      const res = await adminService.getPengajuan(params);
      if (res?.data?.data) {
        setPengajuanList(res.data.data);
      }
      if (res?.summary) {
        setSummary(res.summary);
      }
    } catch (err) {
      console.error('Error fetching pengajuan:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPengajuan();
  }, [statusFilter, jenisFilter]);

  const handleAction = async (id, status) => {
    setActionLoadingId(id);
    try {
      await adminService.updatePengajuanStatus(id, status);
      setMessage({
        type: 'success',
        text: `Pengajuan berhasil ${status === 'disetujui' ? 'disetujui' : 'ditolak'}.`,
      });
      fetchPengajuan();
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.message || 'Gagal memproses pengajuan.',
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleBulkApprove = async () => {
    if (!window.confirm('Setujui seluruh permohonan izin/cuti yang sedang berstatus menunggu?')) {
      return;
    }
    setBulkLoading(true);
    try {
      const res = await adminService.bulkApprovePengajuan();
      setMessage({
        type: 'success',
        text: res.message || 'Semua pengajuan yang menunggu berhasil disetujui.',
      });
      fetchPengajuan();
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.message || 'Gagal memproses persetujuan massal.',
      });
    } finally {
      setBulkLoading(false);
    }
  };

  const handleResetFilter = () => {
    setStatusFilter('semua');
    setJenisFilter('semua');
    setSearch('');
  };

  const displayedList = pengajuanList;

  return (
    <div className="space-y-6">
      {/* Top Header & Stats Badges */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono">
            Sub-Bagian Kepegawaian & Tata Kelola • T.A. {new Date().getFullYear()} • Sistem Presensi Geofence Desa
          </span>
          <h1 className="text-xl lg:text-2xl font-extrabold text-slate-900 tracking-tight mt-0.5">
            Verifikasi Izin & Cuti Pegawai
          </h1>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
            Persetujuan permohonan dispensasi kehadiran, cuti tahunan, sakit, dan tugas luar kantor pegawai desa Way Galih terintegrasi sistem presensi biometrik.
          </p>
        </div>

        {/* Status Badges Group */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 shrink-0 text-xs font-semibold">
          <div className="px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span>Menunggu Aksi: {summary.menunggu ?? 0} Berkas</span>
          </div>
          <div className="px-3 py-1.5 rounded-full bg-emerald-100/70 border border-emerald-300 text-emerald-900 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-700"></span>
            <span>Disetujui: {summary.disetujui ?? 0} Berkas</span>
          </div>
          <div className="px-3 py-1.5 rounded-full bg-red-50 border border-red-200 text-red-700 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-red-500"></span>
            <span>Ditolak: {summary.ditolak ?? 0} Berkas</span>
          </div>
        </div>
      </div>

      {message && (
        <div
          className={`p-3.5 rounded-xl text-xs font-semibold flex items-center justify-between ${
            message.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-red-50 text-red-800 border border-red-200'
          }`}
        >
          <span>{message.text}</span>
          <button
            onClick={() => setMessage(null)}
            className="text-slate-400 hover:text-slate-600 font-bold ml-2 cursor-pointer"
          >
            &times;
          </button>
        </div>
      )}

      {/* Action Banner */}
      <div className="p-4 bg-emerald-50/70 border border-emerald-200/80 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-xl bg-emerald-600 text-white shrink-0 mt-0.5">
            <Shield className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-emerald-950">
              {summary.menunggu ?? 0} Permohonan Membutuhkan Rekomendasi
            </h4>
            <p className="text-[11px] text-emerald-800/80 mt-0.5">
              Keputusan dispensasi kehadiran berdampak langsung pada perhitungan insentif kehadiran pegawai bulan berjalan.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleBulkApprove}
          disabled={bulkLoading}
          className="px-4 py-2 bg-[#004d2b] hover:bg-[#00381f] text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer shadow-xs transition-all shrink-0 disabled:opacity-50"
        >
          <CheckCheck className="w-4 h-4" />
          <span>{bulkLoading ? 'Memproses...' : 'Setujui Semua Terverifikasi'}</span>
        </button>
      </div>

      {/* Filters Bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-2xs space-y-3">
        {/* Tab Buttons */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl text-xs">
          <button
            type="button"
            onClick={() => setStatusFilter('semua')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
              statusFilter === 'semua'
                ? 'bg-[#004d2b] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Semua Pengajuan ({summary.total ?? 0})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('menunggu')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              statusFilter === 'menunggu'
                ? 'bg-[#004d2b] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span>Menunggu Persetujuan</span>
            <span className="px-1.5 py-0.5 rounded-md text-[10px] bg-emerald-500 text-white font-extrabold">
              {summary.menunggu ?? 0}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('disetujui')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
              statusFilter === 'disetujui'
                ? 'bg-[#004d2b] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Disetujui ({summary.disetujui ?? 0})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('ditolak')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
              statusFilter === 'ditolak'
                ? 'bg-[#004d2b] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Ditolak ({summary.ditolak ?? 0})
          </button>
        </div>

        {/* Filter Dropdowns & Search */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {/* Kategori Permohonan */}
            <select
              value={jenisFilter}
              onChange={(e) => setJenisFilter(e.target.value)}
              className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl font-semibold text-slate-700 cursor-pointer focus:outline-emerald-600"
            >
              <option value="semua">Semua Kategori</option>
              <option value="tugas_luar">SPPD / Tugas Luar</option>
              <option value="cuti">Cuti Tahunan</option>
              <option value="sakit">Izin Sakit</option>
              <option value="izin">Izin Keperluan Pribadi</option>
            </select>

            {/* Rentang Tanggal */}
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-slate-700 font-semibold">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span>Bulan Ini ({new Date().toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })})</span>
            </div>

            {/* Wilayah Penugasan */}
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-slate-700 font-semibold">
              <MapPin className="w-3.5 h-3.5 text-slate-400" />
              <span>Semua Wilayah Penugasan</span>
            </div>

            <button
              type="button"
              onClick={handleResetFilter}
              className="flex items-center gap-1 px-3 py-1.5 text-slate-500 hover:text-slate-800 font-semibold cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Filter</span>
            </button>
          </div>

          {/* Search Input */}
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Cari aparatur..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchPengajuan()}
              className="w-full pl-8 pr-3 py-1.5 bg-slate-50 hover:bg-slate-100/70 focus:bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-emerald-600"
            />
          </div>
        </div>
      </div>

      {/* Table of Leave Requests */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[1100px]">
            <thead className="bg-slate-50/75 border-b border-slate-100 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-5 w-[220px] whitespace-nowrap">APARATUR PEMOHON</th>
                <th className="py-3.5 px-5 w-[170px] whitespace-nowrap">JENIS PERMOHONAN</th>
                <th className="py-3.5 px-5 w-[180px] whitespace-nowrap">RENTANG WAKTU & DURASI</th>
                <th className="py-3.5 px-5 min-w-[200px]">ALASAN & KETERANGAN</th>
                <th className="py-3.5 px-5 w-[180px] whitespace-nowrap">LAMPIRAN BERKAS</th>
                <th className="py-3.5 px-5 w-[220px] whitespace-nowrap">STATUS</th>
                <th className="py-3.5 px-5 w-[180px] text-center whitespace-nowrap">AKSI VERIFIKASI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {displayedList.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-10 text-center text-slate-400 font-medium">
                    Tidak ada permohonan izin atau cuti yang ditemukan.
                  </td>
                </tr>
              ) : (
                displayedList.map((item) => {
                  const userName = item.user?.name || 'Aparatur Desa';
                  const userUnit = item.user?.unit_kerja || 'Pemerintah Desa Way Galih';
                  const initials = (userName || 'P')
                    .split(' ')
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join('');

                  const getPill = (jenis) => {
                    const j = String(jenis || '').toUpperCase();
                    if (j.includes('IZIN') || j === 'IZIN_PRIBADI') {
                      return (
                        <div className="inline-flex items-center gap-2 whitespace-nowrap">
                          <span className="w-6 h-6 rounded-md bg-amber-500/10 text-amber-800 flex items-center justify-center shrink-0">
                            <FileText className="w-3.5 h-3.5 stroke-[2]" />
                          </span>
                          <span className="text-xs font-semibold text-slate-800">Izin Pribadi</span>
                        </div>
                      );
                    }
                    if (j.includes('SAKIT')) {
                      return (
                        <div className="inline-flex items-center gap-2 whitespace-nowrap">
                          <span className="w-6 h-6 rounded-md bg-teal-500/10 text-teal-800 flex items-center justify-center shrink-0">
                            <HeartPulse className="w-3.5 h-3.5 stroke-[2]" />
                          </span>
                          <span className="text-xs font-semibold text-slate-800">Izin Sakit</span>
                        </div>
                      );
                    }
                    if (j.includes('CUTI')) {
                      return (
                        <div className="inline-flex items-center gap-2 whitespace-nowrap">
                          <span className="w-6 h-6 rounded-md bg-blue-500/10 text-blue-800 flex items-center justify-center shrink-0">
                            <Calendar className="w-3.5 h-3.5 stroke-[2]" />
                          </span>
                          <span className="text-xs font-semibold text-slate-800">Cuti Tahunan</span>
                        </div>
                      );
                    }
                    if (j.includes('TUGAS') || j.includes('DINAS') || j.includes('SPPD')) {
                      return (
                        <div className="inline-flex items-center gap-2 whitespace-nowrap">
                          <span className="w-6 h-6 rounded-md bg-emerald-500/10 text-[#006338] flex items-center justify-center shrink-0">
                            <Compass className="w-3.5 h-3.5 stroke-[2]" />
                          </span>
                          <span className="text-xs font-semibold text-slate-800">SPPD / Dinas Luar</span>
                        </div>
                      );
                    }
                    return (
                      <div className="inline-flex items-center gap-2 whitespace-nowrap">
                        <span className="w-6 h-6 rounded-md bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                          <FileText className="w-3.5 h-3.5 stroke-[2]" />
                        </span>
                        <span className="text-xs font-semibold text-slate-800">{jenis || 'Permohonan'}</span>
                      </div>
                    );
                  };

                  const isMenunggu = item.status === 'menunggu';
                  const isDisetujui = item.status === 'disetujui';

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                      {/* Pemohon */}
                      <td className="py-4 px-5 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-[#004d2b] text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-2xs">
                            {initials}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900 text-xs">{userName}</p>
                            <p className="text-[10px] text-slate-400">{userUnit}</p>
                          </div>
                        </div>
                      </td>

                      {/* Jenis */}
                      <td className="py-4 px-5 whitespace-nowrap">{getPill(item.jenis)}</td>

                      {/* Rentang & Durasi */}
                      <td className="py-4 px-5 whitespace-nowrap">
                        <div className="text-[11px] font-semibold text-slate-800">
                          {item.rentang_label || formatRentangTanggal(item.tanggal_mulai, item.tanggal_selesai)}
                        </div>
                        <div className="text-[10px] text-slate-400 font-medium mt-0.5">
                          {item.durasi_label || `${hitungTotalHari(item.tanggal_mulai, item.tanggal_selesai)} Hari`}
                        </div>
                      </td>

                      {/* Alasan */}
                      <td className="py-4 px-5 text-slate-700 font-medium max-w-xs">
                        <p className="line-clamp-2 leading-relaxed" title={item.keterangan || '-'}>
                          {item.keterangan || '-'}
                        </p>
                      </td>

                      {/* Lampiran */}
                      <td className="py-4 px-5 whitespace-nowrap">
                        {item.url_lampiran || item.lampiran_path || item.lampiran ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                const fileTarget = item.url_lampiran || item.lampiran_path || item.lampiran;
                                setPreviewFile({
                                  url: fileTarget,
                                  downloadUrl: item.download_url || fileTarget,
                                  title: `Berkas Lampiran - ${userName}`,
                                  subtitle: `${item.jenis?.toUpperCase()} • ${item.keterangan || ''}`,
                                });
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100/90 text-emerald-900 text-xs font-semibold border border-emerald-200 cursor-pointer transition-all active:scale-95 shadow-2xs"
                              title="Klik untuk membuka & melihat berkas"
                            >
                              <Eye className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                              <span className="max-w-[130px] truncate">
                                {item.lampiran && !item.lampiran.includes('/')
                                  ? item.lampiran
                                  : (item.lampiran_path ? item.lampiran_path.split('/').pop() : 'Lihat Berkas')}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                const fileTarget = item.download_url || item.url_lampiran || item.lampiran_path || item.lampiran;
                                window.open(getFullStorageUrl(fileTarget), '_blank');
                              }}
                              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer transition-colors"
                              title="Buka berkas di tab baru"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-slate-400 text-xs italic">Tanpa Lampiran</span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-4 px-5 whitespace-nowrap">
                        {isMenunggu && (
                          <div className="inline-flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse shrink-0" />
                            <span className="text-xs font-semibold text-amber-900">Menunggu Verifikasi Sekdes</span>
                          </div>
                        )}
                        {isDisetujui && (
                          <div className="inline-flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-emerald-600 shrink-0" />
                            <span className="text-xs font-semibold text-emerald-950">Disetujui</span>
                          </div>
                        )}
                        {item.status === 'ditolak' && (
                          <div className="inline-flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-rose-600 shrink-0" />
                            <span className="text-xs font-semibold text-rose-950">Ditolak</span>
                          </div>
                        )}
                      </td>

                      {/* Aksi */}
                      <td className="py-4 px-5 text-center whitespace-nowrap">
                        {isMenunggu ? (
                          <div className="flex items-center justify-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleAction(item.id, 'disetujui')}
                              disabled={actionLoadingId === item.id}
                              className="px-3.5 py-1.5 bg-[#006338] hover:bg-[#004d2b] active:scale-95 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-all disabled:opacity-50 shadow-2xs"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Setujui</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleAction(item.id, 'ditolak')}
                              disabled={actionLoadingId === item.id}
                              className="px-3.5 py-1.5 border border-rose-200 text-rose-700 hover:bg-rose-50 active:scale-95 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-all disabled:opacity-50"
                            >
                              <X className="w-3.5 h-3.5" />
                              <span>Tolak</span>
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400 font-medium">Selesai</span>
                        )}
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
          <span>Menampilkan {displayedList.length > 0 ? 1 : 0} - {displayedList.length} dari {displayedList.length} pengajuan</span>
          <div className="flex items-center gap-1">
            <button className="px-2.5 py-1 rounded-lg border border-slate-200 text-slate-400" disabled>
              &lt;
            </button>
            <button className="px-2.5 py-1 rounded-lg bg-[#004d2b] text-white font-bold">
              1
            </button>
            <button className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-50">
              &gt;
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Info Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Left: Pedoman Regulasi */}
        <div className="p-5 bg-white border border-slate-200/80 rounded-2xl shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2 text-slate-800">
              <Shield className="w-4 h-4 text-emerald-700" />
              <h3 className="text-xs font-bold">Pedoman Regulasi Jam Kerja & Pengajuan Cuti Pegawai</h3>
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              Berdasarkan Peraturan Kepala Desa Way Galih No. 03 Tahun 2023, permohonan Cuti Tahunan wajib diajukan minimal H-3 sebelum pelaksanaan. Pengajuan Izin Sakit lebih dari 1 (satu) hari wajib menyertakan surat keterangan resmi dokter faskes tingkat I. Seluruh dispensasi yang disetujui akan secara otomatis menyinkronkan status presensi biometrik pegawai pada hari kerja yang bersangkutan.
            </p>
          </div>
          <div className="pt-3 mt-3 border-t border-slate-100 flex items-center gap-3 text-[11px] font-semibold text-emerald-800">
            <span className="cursor-pointer hover:underline">Unduh SK Peraturan Desa Lengkap (PDF)</span>
            <span>•</span>
            <span className="text-slate-400">Integrasi SIPADES & Presensi Geofence v2.4</span>
          </div>
        </div>

        {/* Right: Log Audit Persetujuan Hari Ini */}
        <div className="p-5 bg-white border border-slate-200/80 rounded-2xl shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs text-slate-800 font-bold mb-3">
              <span>Log Audit Persetujuan Hari Ini</span>
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            </div>
            <div className="space-y-1.5 text-[11px]">
              <div className="flex justify-between">
                <span className="text-slate-400">Otorisasi Terakhir:</span>
                <span className="font-semibold text-slate-800">Admin Desa Way Galih</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Sinkronisasi Mesin Absensi:</span>
                <span className="font-semibold text-slate-800">Otomatis Terhubung</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Arsip Presensi Terkunci:</span>
                <span className="font-semibold text-emerald-700">{summary.disetujui ?? 0} Berkas Disetujui</span>
              </div>
            </div>
          </div>
          <div className="pt-3 mt-3 border-t border-slate-100 text-right">
            <button
              type="button"
              className="text-xs font-bold text-emerald-800 hover:text-emerald-950 cursor-pointer"
            >
              Buka Seluruh Riwayat Log →
            </button>
          </div>
        </div>
      </div>

      {/* File Preview Modal */}
      <FilePreviewModal
        isOpen={Boolean(previewFile)}
        onClose={() => setPreviewFile(null)}
        fileUrl={previewFile?.url}
        downloadUrl={previewFile?.downloadUrl}
        title={previewFile?.title}
        subtitle={previewFile?.subtitle}
      />
    </div>
  );
}
