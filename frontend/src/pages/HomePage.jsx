import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useAttendance } from '../context/AttendanceContext';
import { useLiveClock } from '../hooks/useLiveClock';
import {
  QrCode,
  Compass,
  CalendarCheck,
  Clock,
  Building2,
  CheckCircle2,
  AlertCircle,
  FileText,
  ChevronDown,
  Calendar,
  Eye,
  PlusCircle,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';
import Modal from '../components/ui/Modal';
import Button from '../components/ui/Button';
import MonthPickerModal from '../components/ui/MonthPickerModal';
import FilePreviewModal from '../components/ui/FilePreviewModal';
import api from '../services/api';
import { getFullStorageUrl } from '../utils/url';
import { formatRentangTanggal } from '../utils/date';

export default function HomePage() {
  const { user } = useAuth();
  const {
    todayStatus,
    monthlySummary,
    selectedMonth,
    setSelectedMonth,
    availableMonths,
  } = useAttendance();
  const { timeString, dateString, rawDate } = useLiveClock();
  const navigate = useNavigate();

  const [showAlreadyCheckedModal, setShowAlreadyCheckedModal] = useState(false);
  const [showMonthPicker, setShowMonthPicker] = useState(false);
  const [myLeaves, setMyLeaves] = useState([]);
  const [loadingLeaves, setLoadingLeaves] = useState(true);
  const [previewFile, setPreviewFile] = useState(null);

  // Fetch riwayat pengajuan cuti/izin user
  const fetchMyLeaves = async () => {
    try {
      const res = await api.get('/pengajuan/my');
      if (res?.data?.data) {
        setMyLeaves(res.data.data);
      }
    } catch (err) {
      console.error('Error fetching my leaves:', err);
    } finally {
      setLoadingLeaves(false);
    }
  };

  useEffect(() => {
    fetchMyLeaves();
  }, []);

  // Dynamic greeting based on current local hour
  const getGreeting = () => {
    const hour = rawDate.getHours();
    if (hour >= 4 && hour < 11) return 'Selamat Pagi';
    if (hour >= 11 && hour < 15) return 'Selamat Siang';
    if (hour >= 15 && hour < 18) return 'Selamat Sore';
    return 'Selamat Malam';
  };

  const isCheckedIn = todayStatus.status !== 'NOT_CHECKED_IN';

  const handleScanClick = () => {
    if (isCheckedIn) {
      setShowAlreadyCheckedModal(true);
    } else {
      navigate('/scan');
    }
  };

  const handleTugasLuarClick = () => {
    if (isCheckedIn) {
      setShowAlreadyCheckedModal(true);
    } else {
      navigate('/tugas-luar');
    }
  };

  const userRole = typeof user?.roles?.[0] === 'string'
    ? user.roles[0]
    : user?.roles?.[0]?.nama || user?.roles?.[0]?.name || 'Aparatur Desa';

  return (
    <div className="p-4 sm:p-6 lg:p-8 animate-in fade-in duration-200">
      {/* Responsive Grid: Single column on mobile, 2-column layout on desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        {/* Left Column: Greeting & Presensi Hari Ini */}
        <div className="lg:col-span-7 space-y-5">
          {/* 1. GREETING & DIGITAL CLOCK CARD */}
          <div className="bg-gradient-to-br from-emerald-50/70 via-white to-slate-50 border border-emerald-100/80 rounded-3xl p-5 sm:p-6 shadow-xs relative overflow-hidden">
            {/* Radar / Target Watermark background decoration */}
            <div className="absolute -right-6 -bottom-6 w-36 h-36 opacity-10 pointer-events-none text-[#006338]">
              <svg viewBox="0 0 100 100" fill="currentColor">
                <circle cx="50" cy="50" r="48" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="4 4" />
                <circle cx="50" cy="50" r="32" fill="none" stroke="currentColor" strokeWidth="2" />
                <circle cx="50" cy="50" r="16" fill="none" stroke="currentColor" strokeWidth="2" />
                <line x1="50" y1="0" x2="50" y2="100" stroke="currentColor" strokeWidth="2" />
                <line x1="0" y1="50" x2="100" y2="50" stroke="currentColor" strokeWidth="2" />
              </svg>
            </div>

            <div className="flex justify-between items-start relative z-10">
              {/* User Sapaan & Jabatan/Role */}
              <div className="space-y-1.5 pr-2">
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight leading-tight">
                  {getGreeting()}, {user?.name || 'Aparatur'}!
                </h2>
                <div className="flex items-center gap-1.5 text-xs text-slate-600 font-medium">
                  <Building2 className="w-3.5 h-3.5 text-[#006338] shrink-0" />
                  <span>
                    {userRole} • {user?.jabatan || 'Pemerintah Desa Way Galih'}
                  </span>
                </div>
              </div>

              {/* Time & Date Widget */}
              <div className="text-right shrink-0">
                <div className="inline-flex items-center gap-1.5 bg-white/95 px-3 py-1.5 rounded-2xl shadow-xs border border-emerald-100 text-[#006338] font-bold text-xs tracking-tight">
                  <Clock className="w-3.5 h-3.5 stroke-[2.2]" />
                  <span className="font-mono">{timeString}</span>
                </div>
                <p className="text-[11px] font-semibold text-slate-500 mt-1.5 leading-snug">
                  {dateString}
                </p>
              </div>
            </div>
          </div>

          {/* 2. PRESENSI HARI INI CARD */}
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-100/90 shadow-sm space-y-4">
            {/* Title & Status Badge Header */}
            <div className="flex items-center justify-between pb-1 flex-wrap gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900 tracking-tight">
                  Presensi Hari Ini
                </h3>
                <p className="text-xs text-slate-500 font-medium mt-0.5">
                  Jam Kerja: 08.00 - 16.00 WIB (Masuk: 06.30 - 08.15 WIB)
                </p>
              </div>

              {/* Dynamic Status Badge (Clean Editorial Status Indicator) */}
              {todayStatus.status === 'NOT_CHECKED_IN' && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 text-slate-700 whitespace-nowrap">
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
                  Belum Presensi
                </span>
              )}

              {todayStatus.status === 'PRESENT_ON_TIME' && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 text-slate-900 whitespace-nowrap">
                  <span className="w-2 h-2 rounded-full bg-emerald-600"></span>
                  Hadir {todayStatus.checkInTime ? `(${todayStatus.checkInTime})` : ''}
                </span>
              )}

              {todayStatus.status === 'PRESENT_LATE' && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 text-slate-900 whitespace-nowrap">
                  <span className="w-2 h-2 rounded-full bg-orange-500"></span>
                  Terlambat {todayStatus.checkInTime ? `(${todayStatus.checkInTime})` : ''}
                </span>
              )}

              {todayStatus.status === 'DUTY_OUTSIDE' && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 text-slate-900 whitespace-nowrap">
                  <span className="w-2 h-2 rounded-full bg-blue-600"></span>
                  Tugas Luar {todayStatus.checkInTime ? `(${todayStatus.checkInTime})` : ''}
                </span>
              )}

              {todayStatus.status === 'ON_LEAVE' && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 text-slate-900 whitespace-nowrap">
                  <span className="w-2 h-2 rounded-full bg-purple-600"></span>
                  Izin / Cuti
                </span>
              )}
            </div>

            {/* Pemberitahuan penolakan Tugas Luar oleh admin.
                Presensi ditolak TIDAK dihitung sebagai kehadiran, sehingga
                pegawai masih boleh presensi ulang (QR atau kirim ulang Tugas Luar). */}
            {todayStatus.alasanPenolakan && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-[11px] text-rose-800 leading-relaxed flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                <span>
                  <strong>Presensi Tugas Luar Anda ditolak admin.</strong> Alasan:{' '}
                  {todayStatus.alasanPenolakan}. Anda masih dapat melakukan presensi
                  ulang hari ini (pindai QR kantor atau kirim ulang Tugas Luar dengan bukti yang lebih jelas).
                </span>
              </div>
            )}

            {/* 3 Main Action Buttons */}
            <div className="space-y-3 pt-1">
              {/* 1. Primary Action: Pindai QR Code Masuk */}
              <button
                onClick={handleScanClick}
                type="button"
                className={`w-full flex items-center justify-center gap-3 py-4 px-4 rounded-2xl font-bold text-sm transition-all transform active:scale-[0.98] cursor-pointer shadow-md ${
                  isCheckedIn
                    ? 'bg-emerald-900/90 text-white shadow-emerald-950/20'
                    : 'bg-[#006338] hover:bg-[#004d2b] text-white shadow-[#006338]/30'
                }`}
              >
                {isCheckedIn ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-300" />
                ) : (
                  <QrCode className="w-5 h-5 stroke-[2.2]" />
                )}
                <span>
                  {isCheckedIn ? 'Presensi Masuk Berhasil' : 'Pindai QR Code Masuk'}
                </span>
              </button>

              {/* 2. Secondary Action: Tugas Luar Kantor */}
              <button
                onClick={handleTugasLuarClick}
                type="button"
                className={`w-full flex items-center justify-center gap-3 py-3.5 px-4 rounded-2xl font-bold text-sm transition-all transform active:scale-[0.98] cursor-pointer shadow-2xs ${
                  isCheckedIn
                    ? 'bg-slate-50 border border-slate-200 text-slate-500 hover:bg-slate-100/70'
                    : 'bg-emerald-50/40 hover:bg-emerald-50/80 active:bg-emerald-100/70 border border-emerald-200/80 text-slate-800'
                }`}
              >
                <Compass className={`w-5 h-5 stroke-[2] ${isCheckedIn ? 'text-slate-400' : 'text-[#006338]'}`} />
                <span>
                  {isCheckedIn ? 'Tugas Luar (Presensi Terpenuhi)' : 'Tugas Luar Kantor'}
                </span>
              </button>

              {/* 3. Tertiary Action: Pengajuan Cuti / Izin */}
              <button
                onClick={() => navigate('/pengajuan')}
                type="button"
                className="w-full flex items-center justify-center gap-3 py-3.5 px-4 bg-emerald-50/40 hover:bg-emerald-50/80 active:bg-emerald-100/70 border border-emerald-200/80 rounded-2xl font-bold text-sm text-slate-800 transition-all transform active:scale-[0.98] cursor-pointer shadow-2xs"
              >
                <CalendarCheck className="w-5 h-5 text-[#006338] stroke-[2]" />
                <span>Pengajuan Cuti</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Rekapitulasi Kehadiran & Riwayat Pengajuan */}
        <div className="lg:col-span-5 space-y-5">
          {/* 3. REKAPITULASI RINGKAS BULANAN */}
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-100 shadow-xs space-y-3.5">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-[#006338]" />
                <span>Rekap Kehadiran</span>
              </h4>

              {/* Button Pilih Bulan */}
              <button
                type="button"
                onClick={() => setShowMonthPicker(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-50 hover:bg-slate-100 rounded-xl border border-slate-200 text-[11px] font-bold text-slate-700 cursor-pointer active:scale-95 transition-all"
                title="Ubah bulan rekap"
              >
                <span>{selectedMonth?.label || 'Bulan Ini'}</span>
                <ChevronDown className="w-3 h-3 text-slate-400" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2.5 text-center">
              <div className="bg-slate-50/80 rounded-2xl p-3 border border-slate-100">
                <span className="text-[10px] font-bold text-slate-500 block uppercase tracking-wider">Hadir</span>
                <span className="text-xl font-black text-slate-900 mt-0.5 block">
                  {monthlySummary.totalHadir}
                </span>
              </div>

              <div className="bg-slate-50/80 rounded-2xl p-3 border border-slate-100">
                <span className="text-[10px] font-bold text-slate-500 block uppercase tracking-wider">Terlambat</span>
                <span className="text-xl font-black text-slate-900 mt-0.5 block">
                  {monthlySummary.totalTerlambat}
                </span>
              </div>

              <div className="bg-slate-50/80 rounded-2xl p-3 border border-slate-100">
                <span className="text-[10px] font-bold text-slate-500 block uppercase tracking-wider">Tugas Luar</span>
                <span className="text-xl font-black text-slate-900 mt-0.5 block">
                  {monthlySummary.totalTugasLuar}
                </span>
              </div>

              <div className="bg-slate-50/80 rounded-2xl p-3 border border-slate-100">
                <span className="text-[10px] font-bold text-slate-500 block uppercase tracking-wider">Izin/Cuti</span>
                <span className="text-xl font-black text-slate-900 mt-0.5 block">
                  {monthlySummary.totalIzinCuti}
                </span>
              </div>
            </div>
          </div>

          {/* 4. RIWAYAT PENGAJUAN DI DASHBOARD USER */}
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-100 shadow-xs space-y-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-100">
                  <CalendarCheck className="w-4 h-4 text-[#006338]" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-slate-900">
                    Riwayat Pengajuan Cuti & Izin
                  </h4>
                  <p className="text-[10px] text-slate-500">
                    Daftar status izin, sakit, cuti, dan SPPD
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => navigate('/pengajuan')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#006338] hover:bg-[#004d2b] text-white text-[11px] font-bold rounded-xl cursor-pointer active:scale-95 transition-all shadow-2xs"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Ajukan</span>
              </button>
            </div>

            {/* Content List */}
            {loadingLeaves ? (
              <div className="py-6 text-center text-xs text-slate-400">
                Memuat data pengajuan...
              </div>
            ) : myLeaves.length === 0 ? (
              <div className="p-5 text-center bg-slate-50/60 rounded-2xl border border-slate-100 space-y-1.5">
                <p className="text-xs font-bold text-slate-700">Belum Ada Pengajuan</p>
                <p className="text-[11px] text-slate-500">
                  Anda belum pernah mengajukan izin, sakit, atau cuti kerja.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {myLeaves.slice(0, 3).map((item) => {
                  const jenisLabel = {
                    cuti: 'Cuti Tahunan',
                    izin: 'Izin Pribadi',
                    sakit: 'Surat Sakit',
                    dinas_luar: 'SPPD / Dinas Luar',
                  }[item.jenis] || item.jenis;

                  const isMenunggu = item.status === 'menunggu';
                  const isDisetujui = item.status === 'disetujui';
                  const isDitolak = item.status === 'ditolak';

                  const fileTarget = item.url_lampiran || item.lampiran_path;

                  return (
                    <div
                      key={item.id}
                      className="p-3 bg-slate-50/70 hover:bg-slate-50 rounded-2xl border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 transition-colors"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-xs text-slate-900">{jenisLabel}</span>
                          {isMenunggu && (
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-900 whitespace-nowrap">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse shrink-0" />
                              <span>Menunggu Persetujuan</span>
                            </span>
                          )}
                          {isDisetujui && (
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-950 whitespace-nowrap">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 shrink-0" />
                              <span>Disetujui</span>
                            </span>
                          )}
                          {isDitolak && (
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-rose-950 whitespace-nowrap">
                              <span className="w-1.5 h-1.5 rounded-full bg-rose-600 shrink-0" />
                              <span>Ditolak</span>
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-600 font-medium">
                          {item.rentang_label || formatRentangTanggal(item.tanggal_mulai, item.tanggal_selesai)} • {item.keterangan}
                        </p>
                      </div>

                      {fileTarget && (
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewFile({
                              url: fileTarget,
                              downloadUrl: item.download_url || fileTarget,
                              title: `Berkas Lampiran - ${jenisLabel}`,
                              subtitle: item.rentang_label || formatRentangTanggal(item.tanggal_mulai, item.tanggal_selesai),
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white hover:bg-emerald-50 text-[#006338] border border-slate-200 hover:border-emerald-200 text-[11px] font-bold cursor-pointer transition-colors shrink-0 self-start sm:self-center shadow-2xs max-w-[210px]"
                        >
                          <Eye className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate" title={item.lampiran_nama || 'Lihat Lampiran'}>
                            {item.lampiran_nama || 'Lihat Lampiran'}
                          </span>
                        </button>
                      )}
                    </div>
                  );
                })}

                {myLeaves.length > 3 && (
                  <div className="text-center pt-1">
                    <button
                      type="button"
                      onClick={() => navigate('/riwayat?tab=pengajuan')}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#006338] hover:underline cursor-pointer"
                    >
                      <span>Lihat Semua ({myLeaves.length} Pengajuan)</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal Pilih Bulan */}
      <MonthPickerModal
        isOpen={showMonthPicker}
        onClose={() => setShowMonthPicker(false)}
        availableMonths={availableMonths}
        selectedMonth={selectedMonth}
        onSelectMonth={setSelectedMonth}
      />

      {/* Modal Already Checked-In Notification */}
      <Modal
        isOpen={showAlreadyCheckedModal}
        onClose={() => setShowAlreadyCheckedModal(false)}
        title="Sudah Melakukan Presensi"
        subtitle="Konfirmasi status kehadiran pegawai"
      >
        <div className="space-y-4">
          <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#006338] text-white flex items-center justify-center font-bold shrink-0">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-bold text-emerald-950">
                Presensi Hari Ini Sudah Tercatat
              </p>
              <p className="text-[11px] text-emerald-800 mt-0.5">
                Waktu masuk:{' '}
                {/* Jangan tampilkan jam karangan. Jika server tidak mengirim waktu,
                    tampilkan tanda hubung agar tidak menyesatkan pegawai. */}
                <span className="font-bold">{todayStatus.checkInTime || '—'}</span>{' '}
                melalui {todayStatus.method || 'QR Code Kantor'}.
              </p>
            </div>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl text-[11px] text-slate-600 leading-relaxed flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
            <span>
              Sesuai tata tertib kehadiran aparatur Pemerintah Desa Way Galih, pencatatan presensi masuk hanya dapat dilakukan 1 (satu) kali per hari kerja.
            </span>
          </div>

          <div className="pt-1">
            <Button
              variant="primary"
              fullWidth
              onClick={() => setShowAlreadyCheckedModal(false)}
            >
              Saya Mengerti
            </Button>
          </div>
        </div>
      </Modal>

      {/* File Preview Modal */}
      <FilePreviewModal
        key={previewFile?.url || 'closed'}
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
