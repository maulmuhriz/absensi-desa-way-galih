import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';
import { getDaftarBulanTersedia, formatTeksPeriode } from '../utils/date';

const AttendanceContext = createContext(null);

// Daftar 12 bulan penuh tahun 2026
export const AVAILABLE_MONTHS = getDaftarBulanTersedia(2026);

// Cari bulan berjalan saat ini (November 2026)
const CURRENT_MONTH_DEFAULT =
  AVAILABLE_MONTHS.find((m) => m.isCurrentMonth) || AVAILABLE_MONTHS[10];

// Rekapitulasi per bulan
const MOCK_MONTHLY_RECAPS = {
  // Bulan Berjalan (November 2026 - Tanggal 1 s.d. 6 Nov)
  '2026-11': { totalHadir: 5, totalTerlambat: 1, totalTugasLuar: 1, totalIzinCuti: 0 },
  // Bulan-bulan yang sudah lewat
  '2026-10': { totalHadir: 20, totalTerlambat: 2, totalTugasLuar: 3, totalIzinCuti: 1 },
  '2026-09': { totalHadir: 21, totalTerlambat: 1, totalTugasLuar: 2, totalIzinCuti: 0 },
  '2026-08': { totalHadir: 19, totalTerlambat: 3, totalTugasLuar: 2, totalIzinCuti: 1 },
  '2026-07': { totalHadir: 22, totalTerlambat: 0, totalTugasLuar: 3, totalIzinCuti: 0 },
  '2026-06': { totalHadir: 18, totalTerlambat: 2, totalTugasLuar: 3, totalIzinCuti: 1 },
  '2026-05': { totalHadir: 20, totalTerlambat: 1, totalTugasLuar: 4, totalIzinCuti: 0 },
  '2026-04': { totalHadir: 19, totalTerlambat: 2, totalTugasLuar: 2, totalIzinCuti: 2 },
  '2026-03': { totalHadir: 21, totalTerlambat: 1, totalTugasLuar: 1, totalIzinCuti: 1 },
  '2026-02': { totalHadir: 18, totalTerlambat: 0, totalTugasLuar: 2, totalIzinCuti: 0 },
  '2026-01': { totalHadir: 20, totalTerlambat: 2, totalTugasLuar: 1, totalIzinCuti: 1 },
  // Bulan masa depan (Desember 2026) belum ada data
  '2026-12': { totalHadir: 0, totalTerlambat: 0, totalTugasLuar: 0, totalIzinCuti: 0 },
};

// Data riwayat presensi per bulan
export const MOCK_HISTORY_BY_MONTH = {
  // Bulan November 2026 (Sekarang)
  '2026-11': [
    {
      id: 1101,
      tanggal: '05 Nov 2026',
      jam: '07:25 WIB',
      status: 'HADIR',
      keterangan: 'Tepat Waktu',
      metode: 'QR Code Kantor',
      lokasi: 'Balai Desa Way Galih (Radius 10m)',
    },
    {
      id: 1102,
      tanggal: '04 Nov 2026',
      jam: '08:10 WIB',
      status: 'TERLAMBAT',
      keterangan: 'Terlambat 10 Mnt',
      metode: 'QR Code Kantor',
      lokasi: 'Balai Desa Way Galih (Radius 14m)',
    },
    {
      id: 1103,
      tanggal: '03 Nov 2026',
      jam: '08:00 WIB',
      status: 'HADIR',
      keterangan: 'Tugas Luar Kantor',
      metode: 'Tugas Luar',
      lokasi: 'Kec. Tanjung Bintang',
      detailTugas: 'Koordinasi penataan administrasi batas desa',
    },
    {
      id: 1104,
      tanggal: '02 Nov 2026',
      jam: '07:42 WIB',
      status: 'HADIR',
      keterangan: 'Tepat Waktu',
      metode: 'QR Code Kantor',
      lokasi: 'Balai Desa Way Galih',
    },
  ],
  // Bulan Oktober 2026
  '2026-10': [
    {
      id: 1001,
      tanggal: '31 Okt 2026',
      jam: '07:35 WIB',
      status: 'HADIR',
      keterangan: 'Tepat Waktu',
      metode: 'QR Code Kantor',
      lokasi: 'Balai Desa Way Galih',
    },
    {
      id: 1002,
      tanggal: '30 Okt 2026',
      jam: '07:40 WIB',
      status: 'HADIR',
      keterangan: 'Tepat Waktu',
      metode: 'QR Code Kantor',
      lokasi: 'Balai Desa Way Galih',
    },
  ],
  // Bulan Juni 2026 (sesuai data mockup PRD)
  '2026-06': [
    {
      id: 601,
      tanggal: '21 Jun 2026',
      jam: '07:28 WIB',
      status: 'HADIR',
      keterangan: 'Tepat Waktu',
      metode: 'QR Code Kantor',
      lokasi: 'Balai Desa Way Galih (Radius 12m)',
    },
    {
      id: 602,
      tanggal: '20 Jun 2026',
      jam: '08:12 WIB',
      status: 'TERLAMBAT',
      keterangan: 'Terlambat 12 Mnt',
      metode: 'QR Code Kantor',
      lokasi: 'Balai Desa Way Galih (Radius 18m)',
    },
    {
      id: 603,
      tanggal: '19 Jun 2026',
      jam: '08:00 WIB',
      status: 'HADIR',
      keterangan: 'Tugas Luar Kantor',
      metode: 'Tugas Luar',
      lokasi: 'Kec. Tanjung Bintang',
      detailTugas: 'Menghadiri rapat koordinasi musrenbang kecamatan',
      fotoUrl: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=600&auto=format&fit=crop&q=80',
    },
  ],
  // Bulan Desember 2026 (Masa Depan) sengaja dikosongkan untuk menguji pesan "Belum ada Riwayat Absensi"
  '2026-12': [],
};

export function AttendanceProvider({ children }) {
  const { user } = useAuth();

  // Status Presensi Hari Ini
  const [todayStatus, setTodayStatus] = useState(() => {
    const saved = localStorage.getItem('today_attendance');
    return saved
      ? JSON.parse(saved)
      : {
          status: 'NOT_CHECKED_IN',
          checkInTime: null,
          method: null,
          notes: null,
        };
  });

  // Bulan yang sedang dipilih (Default = Bulan berjalan saat ini: November 2026)
  const [selectedMonth, setSelectedMonth] = useState(CURRENT_MONTH_DEFAULT);

  const [monthlyRecaps, setMonthlyRecaps] = useState(MOCK_MONTHLY_RECAPS);
  const [historyByMonth, setHistoryByMonth] = useState(MOCK_HISTORY_BY_MONTH);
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
    if (!user) return;
    setLoading(true);
    try {
      const res = await api.get('/attendance/today');
      const data = res.data?.data;
      if (data) {
        if (data.has_attended) {
          let status = 'NOT_CHECKED_IN';
          let checkInTime = null;
          let method = null;
          let notes = null;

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
          }

          const formatted = { status, checkInTime, method, notes };
          setTodayStatus(formatted);
          localStorage.setItem('today_attendance', JSON.stringify(formatted));
        } else {
          const initial = {
            status: 'NOT_CHECKED_IN',
            checkInTime: null,
            method: null,
            notes: null,
          };
          setTodayStatus(initial);
          localStorage.setItem('today_attendance', JSON.stringify(initial));
        }
      }
    } catch {
      // Offline fallback: pertahankan state yang ada
    } finally {
      setLoading(false);
    }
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

  // Simpan / update status presensi lokal
  const recordAttendance = (recordData) => {
    const newRecord = {
      ...todayStatus,
      ...recordData,
      date: new Date().toISOString(),
    };
    setTodayStatus(newRecord);
    localStorage.setItem('today_attendance', JSON.stringify(newRecord));

    // Update monthly summary counter bulan berjalan
    setMonthlyRecaps((prev) => {
      const curKey = CURRENT_MONTH_DEFAULT.key;
      const cur = prev[curKey] || { totalHadir: 0, totalTerlambat: 0, totalTugasLuar: 0, totalIzinCuti: 0 };
      let updated = { ...cur };

      if (recordData.status === 'PRESENT_ON_TIME') {
        updated.totalHadir += 1;
      } else if (recordData.status === 'PRESENT_LATE') {
        updated.totalTerlambat += 1;
      } else if (recordData.status === 'DUTY_OUTSIDE') {
        updated.totalTugasLuar += 1;
      }

      return { ...prev, [curKey]: updated };
    });
  };

  // Reset status presensi hari ini
  const resetTodayAttendance = () => {
    const initial = {
      status: 'NOT_CHECKED_IN',
      checkInTime: null,
      method: null,
      notes: null,
    };
    setTodayStatus(initial);
    localStorage.removeItem('today_attendance');
  };

  return (
    <AttendanceContext.Provider
      value={{
        todayStatus,
        selectedMonth,
        setSelectedMonth,
        availableMonths: AVAILABLE_MONTHS,
        monthlySummary: currentSummary,
        currentPeriodText,
        historyByMonth,
        fetchMonthlyHistory,
        loading,
        recordAttendance,
        resetTodayAttendance,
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
