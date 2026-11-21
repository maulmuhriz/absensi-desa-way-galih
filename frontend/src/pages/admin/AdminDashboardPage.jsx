import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Clock,
  Briefcase,
  FileText,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  RotateCw,
  QrCode,
  Sliders,
  ChevronRight,
  ShieldCheck,
  Camera,
  Eye,
  ExternalLink,
  HeartPulse,
  Calendar,
  Compass,
} from 'lucide-react';
import adminService from '../../services/adminService';
import OfficeSettingsModal from '../../components/admin/OfficeSettingsModal';
import OfficeQrCodeModal from '../../components/admin/OfficeQrCodeModal';
import FilePreviewModal from '../../components/ui/FilePreviewModal';
import FotoTugasLuarModal from '../../components/ui/FotoTugasLuarModal';
import { getFullStorageUrl } from '../../utils/url';

export default function AdminDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [todayLog, setTodayLog] = useState([]);
  const [pendingLeaves, setPendingLeaves] = useState([]);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [previewFile, setPreviewFile] = useState(null);
  const [selectedTugasLuarPhoto, setSelectedTugasLuarPhoto] = useState(null);

  const fetchDashboardData = async () => {
    try {
      const [statsRes, logRes, leaveRes] = await Promise.allSettled([
        adminService.getDashboardStats(),
        adminService.getTodayPresensi(),
        adminService.getPengajuan({ status: 'menunggu', per_page: 5 }),
      ]);

      if (statsRes.status === 'fulfilled' && statsRes.value?.data) {
        setStats(statsRes.value.data);
      }
      if (logRes.status === 'fulfilled' && logRes.value?.data) {
        setTodayLog(logRes.value.data);
      }
      if (leaveRes.status === 'fulfilled' && leaveRes.value?.data?.data) {
        setPendingLeaves(leaveRes.value.data.data);
      }
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchDashboardData();
  };

  // Format today date in Indonesian
  const todayFormatted = new Date().toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).toUpperCase();

  const currentYear = new Date().getFullYear();

  const totalPegawai = stats?.total_pegawai ?? 0;
  const hadirHariIni = stats?.hadir_hari_ini ?? 0;
  const tepatWaktu = stats?.hadir_tepat_waktu ?? 0;
  const terlambat = stats?.terlambat ?? 0;
  const tugasLuar = stats?.tugas_luar ?? 0;
  const pengajuanMenunggu = stats?.pengajuan_menunggu ?? 0;
  const radiusKantor = stats?.office?.radius_meter || 150;
  const officeLat = stats?.office?.latitude ? parseFloat(stats.office.latitude).toFixed(4) : '-5.3591';
  const officeLng = stats?.office?.longitude ? parseFloat(stats.office.longitude).toFixed(4) : '105.3001';
  const jamMasuk = stats?.office?.jam_masuk ? stats.office.jam_masuk.slice(0, 5) + ' WIB' : '08:00 WIB';
  const jamPulang = stats?.office?.jam_pulang ? stats.office.jam_pulang.slice(0, 5) + ' WIB' : '16:00 WIB';

  return (
    <div className="space-y-6">
      {/* Top Welcome Banner */}
      <div className="bg-white rounded-2xl p-4 sm:p-6 border border-slate-200/80 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[10px] sm:text-[11px] font-bold text-slate-400 tracking-wider font-mono">
            <span>{todayFormatted}</span>
            <span>•</span>
            <span>TAHUN ANGGARAN {currentYear}</span>
          </div>
          <h1 className="text-lg sm:text-xl lg:text-2xl font-extrabold text-slate-900 tracking-tight mt-1">
            Selamat Datang di Dasbor Presensi Kantor Desa Way Galih
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 shrink-0">
          <div className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-800 text-[11px] sm:text-xs font-semibold flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse"></span>
            <span>Radius Balai Desa Aktif ({radiusKantor}m)</span>
            <span className="text-slate-400">•</span>
            <span className="text-slate-600">Jam Kerja: {stats?.office?.jam_masuk ? stats.office.jam_masuk.substring(0, 5) : '08:00'} - {stats?.office?.jam_pulang ? stats.office.jam_pulang.substring(0, 5) : '16:00'} WIB</span>
          </div>

          <button
            type="button"
            onClick={() => setShowQrModal(true)}
            className="px-3.5 sm:px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-2xs transition-all"
            title="Tampilkan QR Code untuk dipajang atau dipindai pegawai"
          >
            <QrCode className="w-3.5 h-3.5 text-[#006338]" />
            <span>Tampilkan QR Kantor</span>
          </button>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="px-3.5 sm:px-4 py-2 bg-[#006338] hover:bg-[#004d2b] text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-2xs transition-all disabled:opacity-50"
          >
            <RotateCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>Sinkronisasi Radius</span>
          </button>
        </div>
      </div>

      {/* 4 KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Pegawai */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs font-bold font-mono tracking-wider">
            <span>TOTAL PEGAWAI</span>
            <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="my-3">
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-extrabold text-slate-900">{totalPegawai}</span>
              <span className="text-sm font-semibold text-slate-500">Pegawai</span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Total Aparatur Terdaftar
            </p>
          </div>
        </div>

        {/* Card 2: Hadir Hari Ini */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs font-bold font-mono tracking-wider">
            <span>HADIR HARI INI</span>
            <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="my-3">
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-extrabold text-slate-900">{hadirHariIni}</span>
              <span className="text-lg font-bold text-slate-400">/{totalPegawai}</span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {tepatWaktu} Tepat Waktu, {terlambat} Terlambat
            </p>
          </div>
        </div>

        {/* Card 3: Tugas Luar / Dinas */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs font-bold font-mono tracking-wider">
            <span>TUGAS LUAR / DINAS</span>
            <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700">
              <Briefcase className="w-4 h-4" />
            </div>
          </div>
          <div className="my-3">
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-extrabold text-slate-900">{tugasLuar}</span>
              <span className="text-sm font-semibold text-slate-500">Pegawai</span>
            </div>
            <p className="text-xs text-slate-500 mt-1 truncate">
              Penugasan Lapangan & SPPD
            </p>
          </div>
        </div>

        {/* Card 4: Menunggu Persetujuan */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs font-bold font-mono tracking-wider">
            <span>MENUNGGU PERSETUJUAN</span>
            <div className="p-1.5 rounded-lg bg-amber-50 text-amber-700">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="my-3">
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-extrabold text-slate-900">{pengajuanMenunggu}</span>
              <span className="text-sm font-semibold text-slate-500">Pengajuan</span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Cuti Tahunan, Izin, & SPPD
            </p>
          </div>
        </div>
      </div>

      {/* Quick Review: Verifikasi Permohonan Cuti & Izin */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Verifikasi Permohonan Cuti & Izin
              </h2>
              <p className="text-xs text-slate-500">
                {pengajuanMenunggu} Permohonan Tertunda Menunggu Validasi
              </p>
            </div>
          </div>

          <Link
            to="/admin/verifikasi"
            className="text-xs font-bold text-emerald-700 hover:text-emerald-900 flex items-center gap-1 transition-colors"
          >
            <span>Lihat Semua Pengajuan</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[720px]">
            <thead className="bg-slate-50/75 border-b border-slate-100 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="py-3 px-5 whitespace-nowrap">PEGAWAI / JABATAN</th>
                <th className="py-3 px-5 whitespace-nowrap">JENIS PENGAJUAN</th>
                <th className="py-3 px-5">KETERANGAN / ALASAN</th>
                <th className="py-3 px-5 text-center whitespace-nowrap">LAMPIRAN</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pendingLeaves.length === 0 ? (
                <tr>
                  <td colSpan="4" className="py-8 text-center text-slate-400 font-medium">
                    Tidak ada permohonan cuti atau izin yang sedang menunggu validasi.
                  </td>
                </tr>
              ) : (
                pendingLeaves.map((item) => {
                  const userName = item.user?.name || 'Aparatur Desa';
                  const initials = userName
                    .split(' ')
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join('');

                  const getBadge = (jenis) => {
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

                  const fileTarget = item.url_lampiran || item.lampiran_path || item.lampiran;

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-[#004d2b] text-white flex items-center justify-center font-bold text-xs shrink-0">
                            {initials}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900">{userName}</p>
                            <p className="text-[10px] text-slate-500">{item.user?.jabatan || 'Aparatur Desa'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-5">{getBadge(item.jenis)}</td>
                      <td className="py-3.5 px-5 font-medium text-slate-700">{item.keterangan || '-'}</td>
                      <td className="py-3.5 px-5 text-center">
                        {fileTarget ? (
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewFile({
                                url: fileTarget,
                                downloadUrl: item.download_url || fileTarget,
                                title: `Berkas Pengajuan - ${userName}`,
                                subtitle: `${item.jenis?.toUpperCase()} • ${item.keterangan || ''}`,
                              })
                            }
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-semibold cursor-pointer transition-colors"
                            title="Buka lampiran berkas"
                          >
                            <Eye className="w-3.5 h-3.5 text-emerald-700" />
                            <span>Lihat Berkas</span>
                          </button>
                        ) : (
                          <span className="text-slate-400 text-[11px]">-</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom Grid: 2 Columns (Log Presensi Pagi Ini & Perimeter Balai Desa) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Log Presensi Pagi Ini (span 2) */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden flex flex-col justify-between">
          <div>
            <div className="p-5 border-b border-slate-100 flex items-center gap-3">
              <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
                <Clock className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Log Presensi Pagi Ini
                </h2>
                <p className="text-xs text-slate-500">
                  Aliran rekaman check-in otomatis pegawai Desa Way Galih
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[650px]">
                <thead className="bg-slate-50/75 border-b border-slate-100 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-5 whitespace-nowrap">NAMA PEGAWAI</th>
                    <th className="py-3 px-5 whitespace-nowrap">JAM MASUK</th>
                    <th className="py-3 px-5 whitespace-nowrap">METODE PRESENSI</th>
                    <th className="py-3 px-5 whitespace-nowrap">STATUS PRESENSI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {todayLog.length === 0 ? (
                    <tr>
                      <td colSpan="4" className="py-8 text-center text-slate-400 font-medium">
                        Belum ada aktivitas presensi masuk yang tercatat hari ini.
                      </td>
                    </tr>
                  ) : (
                    todayLog.map((log) => {
                      const initials = (log.name || 'P')
                        .split(' ')
                        .map((n) => n[0])
                        .slice(0, 2)
                        .join('');

                      return (
                        <tr key={log.id} className="hover:bg-slate-50/50 transition-colors">
                          <td className="py-3.5 px-5">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-700 font-bold flex items-center justify-center text-xs shrink-0">
                                {initials}
                              </div>
                              <div>
                                <p className="font-bold text-slate-900">{log.name}</p>
                                <p className="text-[10px] text-slate-500">{log.jabatan || 'Aparatur Desa'}</p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-5 font-mono text-slate-700 font-medium">
                            {log.waktu}
                          </td>
                          <td className="py-3.5 px-5 text-slate-600 font-medium">
                            <div className="flex flex-col gap-1 items-start">
                              <div className="flex items-center gap-1.5">
                                {log.metode === 'qr' ? (
                                  <QrCode className="w-3.5 h-3.5 text-emerald-600" />
                                ) : log.metode === 'tugas_luar' ? (
                                  <Briefcase className="w-3.5 h-3.5 text-blue-600" />
                                ) : (
                                  <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                                )}
                                <span>{log.keterangan || (log.metode === 'qr' ? 'QR Kantor (Lobi)' : log.metode === 'tugas_luar' ? 'Tugas Luar Kantor' : 'GPS Geofence')}</span>
                              </div>
                              {log.foto_tugas_luar && log.foto_tugas_luar.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() => setSelectedTugasLuarPhoto(log)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-800 text-[10px] font-semibold cursor-pointer transition-colors"
                                  title="Lihat foto dokumentasi tugas luar"
                                >
                                  <Camera className="w-3 h-3 text-blue-600" />
                                  <span>Lihat Foto ({log.foto_tugas_luar.length})</span>
                                </button>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-5 whitespace-nowrap">
                            {log.metode === 'tugas_luar' ? (
                              log.status_verifikasi === 'ditolak' ? (
                                <div className="inline-flex items-center gap-2">
                                  <span className="w-2 h-2 rounded-full bg-rose-600 shrink-0" />
                                  <span className="text-xs font-semibold text-rose-950">Ditolak (Tugas Luar)</span>
                                </div>
                              ) : (
                                <div className="inline-flex items-center gap-2">
                                  <span className="w-2 h-2 rounded-full bg-emerald-600 shrink-0" />
                                  <span className="text-xs font-semibold text-emerald-950">Hadir (Tugas Luar)</span>
                                </div>
                              )
                            ) : log.is_late ? (
                              <div className="inline-flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                                <span className="text-xs font-semibold text-rose-950">Terlambat</span>
                              </div>
                            ) : (
                              <div className="inline-flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-emerald-600 shrink-0" />
                                <span className="text-xs font-semibold text-emerald-950">Hadir Tepat Waktu</span>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Column: Perimeter Balai Desa */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-6 flex flex-col justify-between space-y-6">
          <div>
            <div className="flex items-center justify-between text-xs text-slate-400 font-mono tracking-wider mb-2">
              <span>PERIMETER BALAI DESA</span>
              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-700 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                <span>Aman</span>
              </span>
            </div>
            <h3 className="text-base font-extrabold text-slate-900">
              Pusat Presensi Way Galih
            </h3>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              Jl. Raya Way Galih No. 12, Kec. Tanjung Bintang, Kab. Lampung Selatan.
            </p>

            {/* Circular Radar Geofence Graphic */}
            <div className="my-6 flex flex-col items-center justify-center">
              <div className="relative w-40 h-40 flex items-center justify-center">
                {/* Outermost ring */}
                <div className="absolute inset-0 rounded-full border border-emerald-200 bg-emerald-50/30 animate-pulse"></div>
                {/* Middle ring */}
                <div className="absolute inset-4 rounded-full border border-emerald-300 bg-emerald-100/40"></div>
                {/* Inner target circle */}
                <div className="relative z-10 w-24 h-24 rounded-full bg-emerald-100 border-2 border-emerald-500 flex flex-col items-center justify-center p-2 text-center shadow-xs">
                  <MapPin className="w-5 h-5 text-emerald-700" />
                  <span className="text-[10px] font-bold text-emerald-950 mt-0.5">
                    {radiusKantor}m Buffer
                  </span>
                  <span className="text-[9px] font-mono text-emerald-700 leading-tight">
                    {officeLat}°, {officeLng}°
                  </span>
                </div>
              </div>
            </div>

            {/* Schedules */}
            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100 text-xs">
              <div>
                <p className="text-[10px] text-slate-400 font-semibold">Jadwal Masuk</p>
                <p className="font-bold text-slate-800 text-sm mt-0.5">{jamMasuk}</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-400 font-semibold">Jadwal Pulang</p>
                <p className="font-bold text-slate-800 text-sm mt-0.5">{jamPulang}</p>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setShowQrModal(true)}
              className="w-full py-2.5 bg-[#006338] hover:bg-[#004d2b] text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-2xs"
            >
              <QrCode className="w-4 h-4 text-emerald-200" />
              <span>Tampilkan & Cetak QR Code Kantor</span>
            </button>

            <button
              type="button"
              onClick={() => setShowSettingsModal(true)}
              className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Sliders className="w-4 h-4 text-slate-500" />
              <span>Atur Batas Radius & Koordinat</span>
            </button>
          </div>
        </div>
      </div>

      {/* Office QR Code Modal */}
      <OfficeQrCodeModal
        isOpen={showQrModal}
        onClose={() => setShowQrModal(false)}
        office={stats?.office}
      />

      {/* Settings Modal */}
      <OfficeSettingsModal
        isOpen={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
        currentSettings={stats?.office}
        onSaved={(updated) => {
          setStats((prev) => ({
            ...prev,
            office: updated,
          }));
        }}
      />

      {/* File Preview Modal for Leaves */}
      <FilePreviewModal
        key={previewFile?.url || 'closed'}
        isOpen={Boolean(previewFile)}
        onClose={() => setPreviewFile(null)}
        fileUrl={previewFile?.url}
        downloadUrl={previewFile?.downloadUrl}
        title={previewFile?.title}
        subtitle={previewFile?.subtitle}
      />

      {/* Foto Tugas Luar Modal */}
      <FotoTugasLuarModal
        isOpen={Boolean(selectedTugasLuarPhoto)}
        onClose={() => setSelectedTugasLuarPhoto(null)}
        data={selectedTugasLuarPhoto}
        onStatusUpdated={(updatedLog) => {
          setTodayLog((prev) =>
            prev.map((item) => (item.id === updatedLog.id ? { ...item, ...updatedLog } : item))
          );
          setSelectedTugasLuarPhoto((prev) =>
            prev?.id === updatedLog.id ? { ...prev, ...updatedLog } : prev
          );
        }}
      />
    </div>
  );
}
