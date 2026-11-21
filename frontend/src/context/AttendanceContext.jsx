import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';
import { getDaftarBulanTersedia, formatTeksPeriode } from '../utils/date';

const AttendanceContext = createContext(null);

// Daftar 12 bulan penuh tahun berjalan
export const AVAILABLE_MONTHS = getDaftarBulanTersedia(new Date().getFullYear());

// Cari bulan berjalan saat ini
const CURRENT_MONTH_DEFAULT =
  AVAILABLE_MONTHS.find((m) => m.isCurrentMonth) || AVAILABLE_MONTHS[new Date().getMonth()] || AVAILABLE_MONTHS[0];

export function AttendanceProvider({ children }) {
  const { user } = useAuth();

  // Status Presensi Hari Ini
  //
  // BUG YANG DIPERBAIKI: sebelumnya nilai awal diambil dari localStorage dan
  // dibandingkan memakai tanggal PERANGKAT (`new Date().toDateString()`).
  // Jika jam/zona waktu HP pegawai meleset, cache absensi hari sebelumnya
  // dianggap "hari ini" sehingga ScanPage memblokir presensi yang sah.
  //
  // Sekarang cache TIDAK dipakai lagi. Status selalu berasal dari server
  // (/attendance/today -> data.tanggal), dan `tanggalServer` menjadi acuan
  // tunggal untuk menentukan apakah data masih berlaku hari ini.
  const [todayStatus, setTodayStatus] = useState(() => ({
    status: 'NOT_CHECKED_IN',
    checkInTime: null,
    method: null,
    notes: null,
    tanggalServer: null,
    alasanPenolakan: null,
  }));

  // Tanggal menurut server (WIB). Menjadi acuan, bukan tanggal perangkat.
  const [tanggalServer, setTanggalServer] = useState(null);

  // Apakah status hari ini sudah benar-benar diketahui dari server.
  // Guard di ScanPage/TugasLuarPage WAJIB menunggu ini agar tidak memutuskan
  // berdasarkan tebakan/cache.
  const [todayLoaded, setTodayLoaded] = useState(false);

  // Bulan yang sedang dipilih (Default = Bulan berjalan saat ini)
  const [selectedMonth, setSelectedMonth] = useState(CURRENT_MONTH_DEFAULT);

  const [monthlyRecaps, setMonthlyRecaps] = useState({});
  const [historyByMonth, setHistoryByMonth] = useState({});
  const [loading, setLoading] = useState(false);

  // Ambil rekap untuk bulan yang dipilih
  const currentSummary =
    monthlyRecaps[selectedMonth?.key] || {
      totalHadir: 0,
      totalTerlambat: 0,
      totalTugasLuar: 0,
      totalIzinCuti: 0,
    };

  // Periode dinamis (misal: "Periode 01–06 November" atau "Belum ada Riwayat Absensi" jika belum dilalui)
  const currentPeriodText = formatTeksPeriode(selectedMonth);

  // Fetch status presensi hari ini dari server backend murni
  const refreshTodayAttendance = useCallback(async () => {
    if (!user) {
      setTodayLoaded(false);
      return;
    }
    setLoading(true);
    try {
      const res = await api.get('/attendance/today');
      const data = res.data?.data;
      if (data) {
        // Tanggal otoritatif dari server.
        const tgl = data.tanggal ?? null;
        setTanggalServer(tgl);

        let status = 'NOT_CHECKED_IN';
        let checkInTime = null;
        let method = null;
        let notes = null;
        let alasanPenolakan = null;
        let izinCuti = null;

        // Cuti / izin disetujui yang mencakup hari ini.
        if (data.izin_cuti) {
          izinCuti = data.izin_cuti;
        }

        if (data.has_attended) {
          if (data.scan_qr) {
            status = data.scan_qr.status === 'terlambat' ? 'PRESENT_LATE' : 'PRESENT_ON_TIME';
            checkInTime = data.scan_qr.waktu ? data.scan_qr.waktu.slice(0, 5) + ' WIB' : null;
            method = 'QR Code Kantor';
            notes = data.scan_qr.status === 'terlambat' ? 'Terlambat' : 'Tepat Waktu';
          } else if (data.tugas_luar) {
            status = 'DUTY_OUTSIDE';
            checkInTime = data.tugas_luar.waktu ? data.tugas_luar.waktu.slice(0, 5) + ' WIB' : null;
            method = 'Tugas Luar Kantor';
            notes = 'Tugas Luar';
          } else if (data.manual) {
            status = data.manual.status === 'terlambat' ? 'PRESENT_LATE' : 'PRESENT_ON_TIME';
            checkInTime = data.manual.waktu ? data.manual.waktu.slice(0, 5) + ' WIB' : null;
            method = 'Presensi Manual Admin';
            notes = data.manual.alasan || 'Input Manual Admin';
          }
        } else if (data.tugas_luar?.status_verifikasi === 'ditolak') {
          // Tugas Luar sudah ditolak admin: bukan kehadiran, tapi beri tahu alasannya
          // dan biarkan pegawai presensi ulang.
          alasanPenolakan = data.tugas_luar.alasan_penolakan || null;
        }

        // Jika pegawai sedang cuti/izin disetujui dan belum presensi, tampilkan
        // status ON_LEAVE agar UI tidak menyuruhnya presensi.
        if (status === 'NOT_CHECKED_IN' && izinCuti) {
          status = 'ON_LEAVE';
          method = izinCuti.jenis === 'cuti' ? 'Cuti' : 'Izin';
          notes = izinCuti.keterangan || null;
        }

        setTodayStatus({
          status,
          checkInTime,
          method,
          notes,
          alasanPenolakan,
          izinCuti,
          tanggalServer: tgl,
        });
      }
    } catch {
      // Jaringan gagal: JANGAN pertahankan status lama tanpa batas.
      // Tandai belum termuat agar guard tidak memblokir presensi.
      setTodayLoaded(false);
      return;
    } finally {
      setLoading(false);
    }

    setTodayLoaded(true);
  }, [user]);

  // Fetch riwayat dan rekap presensi bulanan dari endpoint resmi backend
  const fetchMonthlyHistory = useCallback(async (monthObj) => {
    if (!user || !monthObj?.key) return;
    try {
      const [yearStr, monthStr] = monthObj.key.split('-');
      const res = await api.get('/attendance/history', {
        params: {
          bulan: parseInt(monthStr, 10),
          tahun: parseInt(yearStr, 10),
        },
      });

      if (res.data?.success) {
        const { rekap, data } = res.data;
        if (rekap) {
          setMonthlyRecaps((prev) => ({
            ...prev,
            [monthObj.key]: {
              totalHadir: rekap.totalHadir ?? 0,
              totalTerlambat: rekap.totalTerlambat ?? 0,
              totalTugasLuar: rekap.totalTugasLuar ?? 0,
              totalIzinCuti: rekap.totalIzinCuti ?? prev[monthObj.key]?.totalIzinCuti ?? 0,
            },
          }));
        }
        setHistoryByMonth((prev) => ({
          ...prev,
          [monthObj.key]: Array.isArray(data) ? data : [],
        }));
      }
    } catch {
      // Biarkan state yang ada jika offline
    }
  }, [user]);

  useEffect(() => {
    refreshTodayAttendance();
  }, [refreshTodayAttendance]);

  useEffect(() => {
    if (selectedMonth) {
      fetchMonthlyHistory(selectedMonth);
    }
  }, [selectedMonth, fetchMonthlyHistory]);

  // Simpan / update status presensi lokal (optimistic update setelah presensi sukses)
  const recordAttendance = (recordData) => {
    setTodayStatus((prev) => ({
      ...prev,
      ...recordData,
      tanggalServer: prev?.tanggalServer ?? tanggalServer,
    }));

    // BUG YANG DIPERBAIKI: dulu counter rekap bulanan ditambah di sini (+1),
    // lalu fetchMonthlyHistory() mengambil angka dari server yang SUDAH memuat
    // absensi tersebut -> angka menjadi dobel. Sekarang rekap selalu diambil
    // ulang dari server (satu sumber kebenaran).
    if (selectedMonth) {
      fetchMonthlyHistory(selectedMonth);
    }
  };

  return (
    <AttendanceContext.Provider
      value={{
        todayStatus,
        tanggalServer,
        todayLoaded,
        selectedMonth,
        setSelectedMonth,
        availableMonths: AVAILABLE_MONTHS,
        monthlySummary: currentSummary,
        currentPeriodText,
        historyByMonth,
        fetchMonthlyHistory,
        loading,
        recordAttendance,
        refreshTodayAttendance,
      }}
    >
      {children}
    </AttendanceContext.Provider>
  );
}

export function useAttendance() {
  const context = useContext(AttendanceContext);
  if (!context) {
    throw new Error('useAttendance must be used within an AttendanceProvider');
  }
  return context;
}
