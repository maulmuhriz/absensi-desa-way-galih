import { useState } from 'react';
import {
  Calendar,
  ChevronDown,
  LogIn,
  AlertCircle,
  MapPin,
  Clock,
  FileX,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useAttendance } from '../context/AttendanceContext';
import Modal from '../components/ui/Modal';
import Button from '../components/ui/Button';
import MonthPickerModal from '../components/ui/MonthPickerModal';

export default function RiwayatPage() {
  const { user } = useAuth();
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

  // Ambil data riwayat sesuai bulan yang dipilih (dari API backend / state history)
  const baseHistory = historyByMonth?.[selectedMonth?.key] || [];
  const historyList = [...baseHistory];

  // Jika bulan yang dipilih adalah bulan berjalan dan sudah presensi hari ini, tambahkan ke paling atas
  if (
    selectedMonth?.isCurrentMonth &&
    todayStatus.status !== 'NOT_CHECKED_IN' &&
    todayStatus.checkInTime
  ) {
    const isLate = todayStatus.status === 'PRESENT_LATE';
    const isTugasLuar = todayStatus.status === 'DUTY_OUTSIDE';
    historyList.unshift({
      id: 999,
      tanggal: 'Hari Ini',
      jam: todayStatus.checkInTime,
      status: isLate ? 'TERLAMBAT' : 'HADIR',
      keterangan: isTugasLuar
        ? 'Tugas Luar Kantor'
        : todayStatus.notes || (isLate ? 'Terlambat' : 'Tepat Waktu'),
      metode: todayStatus.method || 'QR Code Kantor',
      lokasi: 'Balai Desa Way Galih',
    });
  }

  return (
    <div className="p-5 space-y-4 animate-in fade-in duration-200">
      {/* Title & Filter Header (Mockup Hal 15) */}
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Calendar className="w-5 h-5 text-[#006338]" />
            Riwayat Presensi Masuk
          </h2>
          <p className="text-xs text-slate-500 font-medium">
            {user?.roles?.[0] || 'Aparatur Desa'} • {user?.unitKerja || 'Pemerintah Desa Way Galih'}
          </p>
        </div>

        {/* Month Selector Dropdown / Pill (Interaktif 12 Bulan) */}
        <button
          type="button"
          onClick={() => setShowMonthPicker(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200/90 rounded-2xl text-xs font-bold text-slate-700 shadow-2xs hover:border-[#006338] transition-all cursor-pointer active:scale-95"
          title="Klik untuk memilih bulan"
        >
          <Calendar className="w-3.5 h-3.5 text-[#006338]" />
          <span>{selectedMonth?.label || 'November 2026'}</span>
          <ChevronDown className="w-3 h-3 text-slate-400" />
        </button>
      </div>

      {/* Sub Bar (Mockup Hal 15 - Otomatis Periode atau 'Belum ada Riwayat Absensi') */}
      <div className="flex items-center justify-between text-xs pt-1 pb-1 border-b border-slate-100">
        <span className="font-extrabold text-slate-400 tracking-wider text-[10px] uppercase">
          PRESENSI
        </span>
        <span className="font-bold text-slate-700 text-xs">
          {currentPeriodText}
        </span>
      </div>

      {/* TABLE HEADER (Mockup Hal 15) */}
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
            let badgeBg = 'bg-emerald-50 text-emerald-800 border-emerald-200/90';
            if (item.status === 'TERLAMBAT') {
              badgeBg = 'bg-amber-50 text-amber-800 border-amber-200/90';
            } else if (item.status === 'IZIN') {
              badgeBg = 'bg-blue-50 text-blue-800 border-blue-200/90';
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

                {/* Kolom Status Kehadiran */}
                <div className="col-span-4 flex justify-center">
                  <span
                    className={`px-3 py-1 rounded-lg text-[11px] font-black border shadow-2xs ${badgeBg}`}
                  >
                    {item.status}
                  </span>
                </div>

                {/* Kolom Keterangan */}
                <div className="col-span-4 text-right">
                  <p className="text-xs font-semibold text-slate-700 leading-tight">
                    {item.keterangan}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL PILIH BULAN (12 Bulan Lengkap dengan Indikator) */}
      <MonthPickerModal
        isOpen={showMonthPicker}
        onClose={() => setShowMonthPicker(false)}
        availableMonths={availableMonths}
        selectedMonth={selectedMonth}
        onSelectMonth={(m) => setSelectedMonth(m)}
      />

      {/* DETAIL RECORD MODAL */}
      <Modal
        isOpen={!!selectedRecord}
        onClose={() => setSelectedRecord(null)}
        title="Detail Catatan Presensi"
        subtitle={selectedRecord ? `${selectedRecord.tanggal} • ${selectedRecord.jam}` : ''}
      >
        {selectedRecord && (
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3.5 bg-slate-50 border border-slate-100 rounded-2xl">
              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase">Metode Presensi</span>
                <p className="text-xs font-bold text-slate-900">{selectedRecord.metode}</p>
              </div>
              <span className="px-3 py-1 bg-emerald-100 text-[#006338] text-xs font-bold rounded-lg">
                {selectedRecord.status}
              </span>
            </div>

            <div className="space-y-2 text-xs">
              <div className="p-3 bg-white border border-slate-100 rounded-xl flex items-center gap-2.5">
                <MapPin className="w-4 h-4 text-[#006338] shrink-0" />
                <div>
                  <span className="text-slate-400 text-[10px] block font-semibold">Lokasi Geotagging</span>
                  <span className="font-semibold text-slate-800">{selectedRecord.lokasi}</span>
                </div>
              </div>

              <div className="p-3 bg-white border border-slate-100 rounded-xl flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-[#006338] shrink-0" />
                <div>
                  <span className="text-slate-400 text-[10px] block font-semibold">Waktu Tercatat Server</span>
                  <span className="font-semibold text-slate-800">{selectedRecord.jam} ({selectedRecord.keterangan})</span>
                </div>
              </div>

              {selectedRecord.detailTugas && (
                <div className="p-3 bg-white border border-slate-100 rounded-xl space-y-1">
                  <span className="text-slate-400 text-[10px] block font-semibold">Deskripsi Kegiatan</span>
                  <p className="text-slate-700">{selectedRecord.detailTugas}</p>
                </div>
              )}

              {selectedRecord.fotoUrl && (
                <div className="space-y-1 pt-1">
                  <span className="text-slate-400 text-[10px] block font-semibold">Dokumentasi Terverifikasi</span>
                  <img
                    src={selectedRecord.fotoUrl}
                    alt="Dokumentasi Tugas Luar"
                    className="w-full h-40 object-cover rounded-xl border border-slate-200"
                  />
                </div>
              )}
            </div>

            <Button variant="outline" fullWidth onClick={() => setSelectedRecord(null)}>
              Tutup
            </Button>
          </div>
        )}
      </Modal>
    </div>
  );
}
