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
  const [todayStatus, setTodayStatus] = useState(() => {
    try {
      const saved = localStorage.getItem('today_attendance');
      if (saved) {
        const parsed = JSON.parse(saved);
        // Validasi ketat tanggal: pastikan cache hanya berlaku untuk hari kalender yang sama
        if (parsed?.date) {
          const savedDate = new Date(parsed.date).toDateString();
          const todayDate = new Date().toDateString();
          if (savedDate === todayDate) {
            return parsed;
          }
        }
      }
    } catch {
      // Abaikan jika gagal parse
    }
    localStorage.removeItem('today_attendance');
    return {
      status: 'NOT_CHECKED_IN',
      checkInTime: null,
      method: null,
      notes: null,
      date: new Date().toISOString(),
    };
  });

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
          } else if (data.manual) {
            status = data.manual.status === 'terlambat' ? 'PRESENT_LATE' : 'PRESENT_ON_TIME';
            checkInTime = data.manual.waktu ? data.manual.waktu.slice(0, 5) + ' WIB' : null;
            method = 'Presensi Manual Admin';
            notes = data.manual.alasan || 'Input Manual Admin';
          }

          const formatted = { status, checkInTime, method, notes, date: new Date().toISOString() };
          setTodayStatus(formatted);
          localStorage.setItem('today_attendance', JSON.stringify(formatted));
        } else {
          const initial = {
            status: 'NOT_CHECKED_IN',
            checkInTime: null,
            method: null,
            notes: null,
            date: new Date().toISOString(),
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
