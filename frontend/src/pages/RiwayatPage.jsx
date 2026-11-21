import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  Calendar,
  ChevronDown,
  LogIn,
  AlertCircle,
  MapPin,
  Clock,
  FileX,
  CheckCircle2,
  CalendarCheck,
  Eye,
  PlusCircle,
  FileText,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useAttendance } from '../context/AttendanceContext';
import Modal from '../components/ui/Modal';
import Button from '../components/ui/Button';
import MonthPickerModal from '../components/ui/MonthPickerModal';
import FilePreviewModal from '../components/ui/FilePreviewModal';
import api from '../services/api';
import { getFullStorageUrl } from '../utils/url';
import { formatRentangTanggal } from '../utils/date';

export default function RiwayatPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'presensi'; // 'presensi' | 'pengajuan'

  const {
    todayStatus,
    selectedMonth,
    setSelectedMonth,
    availableMonths,
    currentPeriodText,
    historyByMonth,
  } = useAttendance();

  const [selectedRecord, setSelectedRecord] = useState(null);
  const [showMonthPicker, setShowMonthPicker] = useState(false);
  const [myLeaves, setMyLeaves] = useState([]);
  const [loadingLeaves, setLoadingLeaves] = useState(false);
  const [previewFile, setPreviewFile] = useState(null);

  // Ambil data riwayat presensi dari database backend
  const historyList = historyByMonth?.[selectedMonth?.key] || [];

  const fetchMyLeaves = async () => {
    setLoadingLeaves(true);
    try {
      const res = await api.get('/pengajuan/my');
      if (res?.data?.data) {
        setMyLeaves(res.data.data);
      }
    } catch (err) {
      console.error('Error fetching leaves:', err);
    } finally {
      setLoadingLeaves(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'pengajuan') {
      fetchMyLeaves();
    }
  }, [activeTab]);

  const userRole = typeof user?.roles?.[0] === 'string'
    ? user.roles[0]
    : user?.roles?.[0]?.nama || user?.roles?.[0]?.name || 'Aparatur Desa';

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-5 max-w-5xl mx-auto animate-in fade-in duration-200">
      {/* Tab Switcher */}
      <div className="flex items-center gap-2 p-1 bg-slate-100 rounded-2xl border border-slate-200/80">
        <button
          type="button"
          onClick={() => setSearchParams({ tab: 'presensi' })}
          className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            activeTab === 'presensi'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Calendar className="w-4 h-4 text-[#006338]" />
          <span>Presensi Masuk</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setSearchParams({ tab: 'pengajuan' });
            fetchMyLeaves();
          }}
          className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            activeTab === 'pengajuan'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <CalendarCheck className="w-4 h-4 text-[#006338]" />
          <span>Pengajuan Cuti / Izin</span>
        </button>
      </div>

      {activeTab === 'presensi' ? (
        <>
          {/* Title & Filter Header */}
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 tracking-tight flex items-center gap-2">
                <Calendar className="w-5 h-5 text-[#006338]" />
                Riwayat Presensi Masuk
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                {userRole} • {user?.jabatan || 'Pemerintah Desa Way Galih'}
              </p>
            </div>

            {/* Month Selector Dropdown / Pill */}
            <button
              type="button"
              onClick={() => setShowMonthPicker(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200/90 rounded-2xl text-xs font-bold text-slate-700 shadow-2xs hover:border-[#006338] transition-all cursor-pointer active:scale-95"
              title="Klik untuk memilih bulan"
            >
              <Calendar className="w-3.5 h-3.5 text-[#006338]" />
              <span>{selectedMonth?.label || new Date().toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}</span>
              <ChevronDown className="w-3 h-3 text-slate-400" />
            </button>
          </div>

          {/* Sub Bar */}
          <div className="flex items-center justify-between text-xs pt-1 pb-1 border-b border-slate-100">
            <span className="font-extrabold text-slate-400 tracking-wider text-[10px] uppercase">
              PRESENSI
            </span>
            <span className="font-bold text-slate-700 text-xs">
              {currentPeriodText}
            </span>
          </div>

          {/* TABLE HEADER */}
          <div className="grid grid-cols-12 text-[10px] font-bold text-slate-400 tracking-wider uppercase px-3 py-1">
            <div className="col-span-4">TANGGAL</div>
            <div className="col-span-4 text-center">STATUS KEHADIRAN</div>
            <div className="col-span-4 text-right">KETERANGAN</div>
          </div>

          {/* ATTENDANCE LIST ATAU PESAN KOSONG */}
          {historyList.length === 0 ? (
            <div className="p-10 text-center bg-white rounded-3xl border border-slate-100 shadow-xs space-y-2">
              <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                <FileX className="w-6 h-6 stroke-[1.8]" />
              </div>
              <h3 className="text-sm font-bold text-slate-800">
                Belum ada Riwayat Absensi
              </h3>
              <p className="text-xs text-slate-500 max-w-xs mx-auto leading-relaxed">
                Tidak ada catatan kehadiran yang tercatat untuk {selectedMonth?.label}.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {historyList.map((item) => {
                let dotColor = 'bg-emerald-600';
                if (item.status === 'TERLAMBAT') {
                  dotColor = 'bg-amber-500';
                } else if (item.status === 'IZIN') {
                  dotColor = 'bg-blue-600';
                } else if (item.status === 'DITOLAK' || item.status_verifikasi === 'ditolak') {
                  dotColor = 'bg-rose-600';
                }

                return (
                  <div
                    key={item.id}
                    onClick={() => setSelectedRecord(item)}
                    className="grid grid-cols-12 items-center p-3.5 bg-white hover:bg-slate-50 border border-slate-100 rounded-2xl shadow-xs transition-all cursor-pointer group active:scale-[0.99]"
                  >
                    {/* Kolom Tanggal & Jam */}
                    <div className="col-span-4 space-y-0.5">
                      <p className="text-xs font-bold text-slate-900 group-hover:text-[#006338] transition-colors">
                        {item.tanggal}
                      </p>
                      <p className="text-[11px] text-slate-500 font-medium flex items-center gap-1">
                        {item.status === 'TERLAMBAT' ? (
                          <AlertCircle className="w-3 h-3 text-amber-500 shrink-0" />
                        ) : (
                          <LogIn className="w-3 h-3 text-[#006338] shrink-0" />
                        )}
                        <span>{item.jam}</span>
                      </p>
                    </div>

                    {/* Kolom Status (Clean Dot Indicator) */}
                    <div className="col-span-4 flex justify-center">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-slate-100 text-slate-800">
                        <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
                        <span>{item.status}</span>
                      </span>
                    </div>

                    {/* Kolom Keterangan */}
                    <div className="col-span-4 text-right">
                      <p className="text-[11px] font-semibold text-slate-700 truncate">
                        {item.keterangan}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {item.jarak}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      ) : (
        /* TAB 2: RIWAYAT PENGAJUAN CUTI & IZIN */
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 tracking-tight flex items-center gap-2">
                <CalendarCheck className="w-5 h-5 text-[#006338]" />
                Riwayat Pengajuan Cuti & Izin
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                Daftar permohonan dispensasi kehadiran, cuti, dan tugas dinas luar
              </p>
            </div>

            <button
              type="button"
              onClick={() => navigate('/pengajuan')}
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#006338] hover:bg-[#004d2b] text-white text-xs font-bold rounded-xl cursor-pointer active:scale-95 transition-all shadow-2xs"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Ajukan Baru</span>
            </button>
          </div>

          {loadingLeaves ? (
            <div className="p-10 text-center bg-white rounded-3xl border border-slate-100 text-xs text-slate-400">
              Memuat data riwayat pengajuan...
            </div>
          ) : myLeaves.length === 0 ? (
            <div className="p-10 text-center bg-white rounded-3xl border border-slate-100 shadow-xs space-y-2">
              <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                <FileX className="w-6 h-6 stroke-[1.8]" />
              </div>
              <h3 className="text-sm font-bold text-slate-800">
                Belum ada Pengajuan
              </h3>
              <p className="text-xs text-slate-500 max-w-xs mx-auto leading-relaxed">
                Anda belum pernah mengajukan surat izin, sakit, atau cuti tahunan.
              </p>
              <button
                type="button"
                onClick={() => navigate('/pengajuan')}
                className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 bg-[#006338] text-white rounded-xl text-xs font-bold shadow-2xs"
              >
                Buat Pengajuan Sekarang
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {myLeaves.map((item) => {
                const jenisLabel = {
                  cuti: 'Cuti Tahunan',
                  izin: 'Izin Pribadi',
                  sakit: 'Surat Sakit Dokter',
                  dinas_luar: 'SPPD / Dinas Luar',
                }[item.jenis] || item.jenis;

                const isMenunggu = item.status === 'menunggu';
                const isDisetujui = item.status === 'disetujui';
                const isDitolak = item.status === 'ditolak';

                const fileTarget = item.url_lampiran || item.lampiran_path;

                return (
                  <div
                    key={item.id}
                    className="p-4 bg-white hover:bg-slate-50/80 rounded-2xl border border-slate-200/80 shadow-2xs space-y-3 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-bold text-sm text-slate-900">{jenisLabel}</h4>
                          {isMenunggu && (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-900 whitespace-nowrap">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse shrink-0" />
                              <span>Menunggu Persetujuan</span>
                            </span>
                          )}
                          {isDisetujui && (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-950 whitespace-nowrap">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 shrink-0" />
                              <span>Disetujui</span>
                            </span>
                          )}
                          {isDitolak && (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-950 whitespace-nowrap">
                              <span className="w-1.5 h-1.5 rounded-full bg-rose-600 shrink-0" />
                              <span>Ditolak</span>
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 font-semibold mt-1">
                          Periode: <strong className="text-slate-800">{item.rentang_label || formatRentangTanggal(item.tanggal_mulai, item.tanggal_selesai)}</strong>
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
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 text-xs font-semibold cursor-pointer transition-colors shrink-0 shadow-2xs"
                          title="Buka lampiran berkas"
                        >
                          <Eye className="w-3.5 h-3.5 text-[#006338] shrink-0" />
                          <span className="max-w-[180px] truncate" title={item.lampiran_nama || 'Lihat Berkas'}>
                            {item.lampiran_nama || 'Lihat Berkas'}
                          </span>
                        </button>
                      )}
                    </div>

                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs text-slate-700 space-y-1">
                      <span className="font-bold text-slate-500 text-[10px] block">ALASAN / KETERANGAN:</span>
                      <p className="font-medium leading-relaxed">{item.keterangan || '-'}</p>
                    </div>

                    {item.diproses_oleh?.name && (
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                        <UserCheck className="w-3.5 h-3.5 text-emerald-700" />
                        <span>Diverifikasi oleh: <strong className="text-slate-700">{item.diproses_oleh.name}</strong></span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Modal Detail Presensi Masuk */}
      <Modal
        isOpen={Boolean(selectedRecord)}
        onClose={() => setSelectedRecord(null)}
        title="Detail Presensi Pegawai"
        subtitle="Rincian catatan kehadiran harian aparatur"
      >
        {selectedRecord && (
          <div className="space-y-4">
            <div className={`p-4 rounded-2xl flex items-center justify-between border ${
              selectedRecord.status === 'DITOLAK' || selectedRecord.status_verifikasi === 'ditolak'
                ? 'bg-rose-50 border-rose-200'
                : 'bg-emerald-50 border-emerald-200'
            }`}>
              <div>
                <p className={`text-xs font-bold ${
                  selectedRecord.status === 'DITOLAK' || selectedRecord.status_verifikasi === 'ditolak'
                    ? 'text-rose-950'
                    : 'text-emerald-950'
                }`}>
                  {selectedRecord.tanggal}
                </p>
                <p className={`text-xs mt-0.5 ${
                  selectedRecord.status === 'DITOLAK' || selectedRecord.status_verifikasi === 'ditolak'
                    ? 'text-rose-800'
                    : 'text-emerald-800'
                }`}>
                  Waktu Masuk: <span className="font-bold font-mono">{selectedRecord.jam}</span>
                </p>
              </div>
              <span className={`px-3 py-1 rounded-lg text-xs font-bold ${
                selectedRecord.status === 'DITOLAK' || selectedRecord.status_verifikasi === 'ditolak'
                  ? 'bg-rose-600 text-white'
                  : 'bg-[#006338] text-white'
              }`}>
                {selectedRecord.status}
              </span>
            </div>

            {selectedRecord.alasan_penolakan && (
              <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-xs space-y-1">
                <span className="font-bold text-rose-900 block">Catatan Penolakan Admin:</span>
                <p className="text-rose-700 leading-relaxed">{selectedRecord.alasan_penolakan}</p>
              </div>
            )}

            <div className="space-y-3 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-100">
              <div className="flex justify-between py-1 border-b border-slate-200/60">
                <span className="text-slate-500">Metode Verifikasi</span>
                <span className="font-bold text-slate-800">{selectedRecord.keterangan}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200/60">
                <span className="text-slate-500">Lokasi / Jarak</span>
                <span className="font-bold text-slate-800">{selectedRecord.jarak}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-500">Unit Kerja</span>
                <span className="font-bold text-slate-800">{user?.jabatan || 'Pemerintah Desa Way Galih'}</span>
              </div>
            </div>

            <Button
              variant="outline"
              fullWidth
              onClick={() => setSelectedRecord(null)}
            >
              Tutup
            </Button>
          </div>
        )}
      </Modal>

      {/* Month Picker Modal */}
      <MonthPickerModal
        isOpen={showMonthPicker}
        onClose={() => setShowMonthPicker(false)}
        availableMonths={availableMonths}
        selectedMonth={selectedMonth}
        onSelectMonth={setSelectedMonth}
      />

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
