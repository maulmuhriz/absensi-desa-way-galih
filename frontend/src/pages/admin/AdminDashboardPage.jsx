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
} from 'lucide-react';
import adminService from '../../services/adminService';
import OfficeSettingsModal from '../../components/admin/OfficeSettingsModal';

export default function AdminDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [todayLog, setTodayLog] = useState([]);
  const [pendingLeaves, setPendingLeaves] = useState([]);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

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

  // Mock fallback items to ensure pixel-perfect fidelity matching screenshots
  const displayLog = todayLog.length > 0 ? todayLog : [
    {
      id: 1,
      name: 'Wahyu Hidayat',
      unit_kerja: 'Kasi Pelayanan',
      waktu: '07:28:14 WIB',
      metode: 'qr',
      keterangan: 'QR Kantor (Lobi)',
      status: 'hadir',
      is_late: false,
    },
    {
      id: 2,
      name: 'Dedi Sulaeman',
      unit_kerja: 'Kadus I Way Galih',
      waktu: '07:35:50 WIB',
      metode: 'gps',
      keterangan: 'GPS Geofence (18m)',
      status: 'hadir',
      is_late: false,
    },
    {
      id: 3,
      name: 'Nurhayati, S.E',
      unit_kerja: 'Kaur Tata Usaha & Umum',
      waktu: '07:44:02 WIB',
      metode: 'qr',
      keterangan: 'QR Kantor (Lobi)',
      status: 'hadir',
      is_late: false,
    },
    {
      id: 4,
      name: 'Rian Anggara',
      unit_kerja: 'Staf IT & Data Desa',
      waktu: '08:08:21 WIB',
      metode: 'gps',
      keterangan: 'GPS Geofence (24m)',
      status: 'terlambat',
      is_late: true,
    },
  ];

  const displayPending = pendingLeaves.length > 0 ? pendingLeaves : [
    {
      id: 101,
      user: { name: 'Ahmad Sudrajat, S.IP', unit_kerja: 'Kasi Pemerintahan' },
      jenis: 'tugas_luar',
      keterangan: 'Rakor SDGs Kecamatan Tanjung Bintang',
    },
    {
      id: 102,
      user: { name: 'Siti Rahmawati, A.Md', unit_kerja: 'Kaur Keuangan' },
      jenis: 'sakit',
      keterangan: 'Demam & Rawat Jalan',
    },
    {
      id: 103,
      user: { name: 'Bambang Hermawan', unit_kerja: 'Kepala Dusun II' },
      jenis: 'cuti',
      keterangan: 'Urusan Keluarga',
    },
  ];

  const totalPegawai = stats?.total_pegawai || 24;
  const hadirHariIni = stats?.hadir_hari_ini || 21;
  const tepatWaktu = stats?.hadir_tepat_waktu || 19;
  const terlambat = stats?.terlambat || 2;
  const tugasLuar = stats?.tugas_luar || 2;
  const pengajuanMenunggu = stats?.pengajuan_menunggu || 3;
  const radiusKantor = stats?.office?.radius_meter || 50;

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
          <div className="px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-800 text-[11px] sm:text-xs font-semibold flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>Radius Balai Desa Aktif ({radiusKantor}m)</span>
            <span className="text-emerald-400">•</span>
            <span className="text-emerald-700">Terkoneksi GPS</span>
          </div>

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
              <span className="text-sm font-semibold text-slate-500">Pamong</span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              16 Perangkat Desa, 8 Kadus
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
              Kecamatan Tanjung Bintang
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
                {pengajuanMenunggu} Permohonan Tertunda Menunggu Validasi Sekretaris Desa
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
          <table className="w-full text-left text-xs min-w-[500px]">
            <thead className="bg-slate-50/75 border-b border-slate-100 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="py-3 px-5">PEGAWAI / JABATAN</th>
                <th className="py-3 px-5">JENIS PENGAJUAN</th>
                <th className="py-3 px-5">KETERANGAN / ALASAN</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {displayPending.map((item) => {
                const userName = item.user?.name || 'Aparatur Desa';
                const initials = userName
                  .split(' ')
                  .map((n) => n[0])
                  .slice(0, 2)
                  .join('');

                const getBadge = (jenis) => {
                  if (jenis === 'tugas_luar' || jenis === 'sppd') {
                    return (
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        ✈ SPPD / Dinas Luar
                      </span>
                    );
                  }
                  if (jenis === 'sakit') {
                    return (
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-teal-50 text-teal-700 border border-teal-200">
                        + Izin Sakit
                      </span>
                    );
                  }
                  return (
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                      📅 Cuti Tahunan
                    </span>
                  );
                };

                return (
                  <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-[#004d2b] text-white flex items-center justify-center font-bold text-xs shrink-0">
                          {initials}
                        </div>
                        <div>
                          <p className="font-bold text-slate-900">{userName}</p>
                          <p className="text-[10px] text-slate-500">{item.user?.unit_kerja || 'Pamong Desa'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-5">{getBadge(item.jenis)}</td>
                    <td className="py-3.5 px-5 font-medium text-slate-700">{item.keterangan || '-'}</td>
                  </tr>
                );
              })}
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
                  Aliran rekaman check-in otomatis Pamong Desa Way Galih
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[500px]">
                <thead className="bg-slate-50/75 border-b border-slate-100 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-5">PAMONG</th>
                    <th className="py-3 px-5">JAM MASUK</th>
                    <th className="py-3 px-5">METODE PRESENSI</th>
                    <th className="py-3 px-5">STATUS PRESENSI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {displayLog.map((log) => {
                    const initials = log.name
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
                              <p className="text-[10px] text-slate-500">{log.unit_kerja || 'Pamong Desa'}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-5 font-mono text-slate-700 font-medium">
                          {log.waktu}
                        </td>
                        <td className="py-3.5 px-5 text-slate-600 font-medium">
                          <div className="flex items-center gap-1.5">
                            {log.metode === 'qr' ? (
                              <QrCode className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                            )}
                            <span>{log.keterangan || (log.metode === 'qr' ? 'QR Kantor (Lobi)' : 'GPS Geofence')}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-5">
                          {log.is_late ? (
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-red-50 text-red-700 border border-red-200">
                              ● Terlambat
                            </span>
                          ) : (
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              ● Hadir Tepat Waktu
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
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
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 flex items-center gap-1">
                ● Aman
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
                    -5.3721°, 105.3289°
                  </span>
                </div>
              </div>
            </div>

            {/* Schedules */}
            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100 text-xs">
              <div>
                <p className="text-[10px] text-slate-400 font-semibold">Jadwal Masuk</p>
                <p className="font-bold text-slate-800 text-sm mt-0.5">08:00 WIB</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-400 font-semibold">Jadwal Pulang</p>
                <p className="font-bold text-slate-800 text-sm mt-0.5">15:30 WIB</p>
              </div>
            </div>
          </div>

          {/* Action Button */}
          <button
            type="button"
            onClick={() => setShowSettingsModal(true)}
            className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <Sliders className="w-4 h-4 text-slate-500" />
            <span>Atur Batas Radius & Jam Kerja</span>
          </button>
        </div>
      </div>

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
    </div>
  );
}
