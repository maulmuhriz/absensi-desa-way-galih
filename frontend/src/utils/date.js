const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const BULAN = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];
const BULAN_PENDEK = [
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

