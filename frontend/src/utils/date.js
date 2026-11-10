const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
export const BULAN = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];
export const BULAN_PENDEK = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des'
];

/**
 * Format tanggal: "Senin, 24 Okt 2026"
 */
export function formatTanggalLengkap(date = new Date()) {
  const d = new Date(date);
  const hari = HARI[d.getDay()];
  const tgl = d.getDate();
  const bln = BULAN_PENDEK[d.getMonth()];
  const thn = d.getFullYear();
  return `${hari}, ${tgl} ${bln} ${thn}`;
}

/**
 * Format jam: "15:06:19 WIB"
 */
export function formatJamWIB(date = new Date()) {
  const d = new Date(date);
  const pad = (n) => String(n).padStart(2, '0');
  const h = pad(d.getHours());
  const m = pad(d.getMinutes());
  const s = pad(d.getSeconds());
  return `${h}:${m}:${s} WIB`;
}

/**
 * Format ringkas: "24 Okt 2026"
 */
export function formatTanggalPendek(date) {
  if (!date) return '-';
  const d = new Date(date);
  return `${d.getDate()} ${BULAN_PENDEK[d.getMonth()]} ${d.getFullYear()}`;
}

/**
 * Menghitung jumlah hari kerja (Senin - Jumat) antara dua tanggal
 */
export function hitungHariKerja(startDateStr, endDateStr) {
  if (!startDateStr || !endDateStr) return 0;
  const start = new Date(startDateStr);
  const end = new Date(endDateStr);
  if (start > end) return 0;

  let count = 0;
  const cur = new Date(start);
  while (cur <= end) {
    const dayOfWeek = cur.getDay();
    if (dayOfWeek !== 0 && dayOfWeek !== 6) { // Bukan Minggu (0) & Sabtu (6)
      count++;
    }
    cur.setDate(cur.getDate() + 1);
  }
  return count;
}

/**
 * Menghitung hari kerja berikutnya setelah tanggal selesai cuti
 */
export function getHariKembaliBertugas(endDateStr) {
  if (!endDateStr) return '';
  const cur = new Date(endDateStr);
  cur.setDate(cur.getDate() + 1);

  // Jika jatuh pada Sabtu (6), geser ke Senin (+2)
  if (cur.getDay() === 6) {
    cur.setDate(cur.getDate() + 2);
  } else if (cur.getDay() === 0) {
    // Jika jatuh pada Minggu (0), geser ke Senin (+1)
    cur.setDate(cur.getDate() + 1);
  }

  const hari = HARI[cur.getDay()];
  const tgl = cur.getDate();
  const bln = BULAN[cur.getMonth()];
  const thn = cur.getFullYear();
  return `${hari}, ${tgl} ${bln} ${thn}`;
}

/**
 * Menghitung jumlah hari dalam suatu bulan dan tahun tertentu
 */
export function getDaysInMonth(year, monthIndex) {
  return new Date(year, monthIndex + 1, 0).getDate();
}

/**
 * Mengambil daftar 12 bulan dalam setahun (Januari s.d. Desember)
 * Ditandai apakah bulan tersebut sudah lewat, sedang berjalan, atau belum dilalui (masa depan)
 */
export function getDaftarBulanTersedia(year = 2026) {
  const now = new Date();
  const nowMonth = now.getMonth(); // 10 untuk November
  const nowYear = now.getFullYear(); // 2026

  const result = [];
  for (let m = 0; m < 12; m++) {
    const isCurrent = year === nowYear && m === nowMonth;
    const isFuture = year > nowYear || (year === nowYear && m > nowMonth);
    const isPast = year < nowYear || (year === nowYear && m < nowMonth);

    result.push({
      key: `${year}-${String(m + 1).padStart(2, '0')}`,
      monthIndex: m,
      year: year,
      monthName: BULAN[m],
      label: `${BULAN[m]} ${year}`,
      isCurrentMonth: isCurrent,
      isFutureMonth: isFuture,
      isPastMonth: isPast,
      daysInMonth: getDaysInMonth(year, m),
    });
  }
  return result;
}

/**
 * Menghasilkan teks periode otomatis:
 * - Jika bulan belum dilalui (masa depan): "Belum ada Riwayat Absensi"
 * - Jika bulan berjalan (misal November): "Periode 01–[Hari Ini] November"
 * - Jika bulan lalu (misal Oktober): "Periode 01–31 Oktober"
 */
export function formatTeksPeriode(monthObj) {
  if (!monthObj) return 'Periode 01–06 November';

  const pad = (n) => String(n).padStart(2, '0');
  const now = new Date();
  const todayDate = now.getDate();

  if (monthObj.isFutureMonth) {
    return 'Belum ada Riwayat Absensi';
  }

  if (monthObj.isCurrentMonth) {
    const endDay = Math.min(todayDate, monthObj.daysInMonth);
    return `Periode 01–${pad(endDay)} ${monthObj.monthName}`;
  } else {
    return `Periode 01–${pad(monthObj.daysInMonth)} ${monthObj.monthName}`;
  }
}

/**
 * Format rentang tanggal bersih: "10 Nov 2026 s/d 11 Nov 2026" atau "10 Nov 2026"
 */
export function formatRentangTanggal(startDate, endDate) {
  if (!startDate && !endDate) return '-';
  if (!endDate) return formatTanggalPendek(startDate);

  const d1 = new Date(startDate);
  const d2 = new Date(endDate);
  if (isNaN(d1) || isNaN(d2)) {
    return `${startDate} s/d ${endDate}`;
  }

  const str1 = formatTanggalPendek(d1);
  const str2 = formatTanggalPendek(d2);

  if (str1 === str2) {
    return str1;
  }
  return `${str1} s/d ${str2}`;
}

/**
 * Hitung total hari kalender antara dua tanggal (inklusif)
 */
export function hitungTotalHari(startDate, endDate) {
  if (!startDate) return 1;
  const d1 = new Date(startDate);
  const d2 = endDate ? new Date(endDate) : d1;
  if (isNaN(d1) || isNaN(d2)) return 1;

  const utc1 = Date.UTC(d1.getFullYear(), d1.getMonth(), d1.getDate());
  const utc2 = Date.UTC(d2.getFullYear(), d2.getMonth(), d2.getDate());
  const diffDays = Math.floor(Math.abs(utc2 - utc1) / (1000 * 60 * 60 * 24)) + 1;
  return diffDays;
}
