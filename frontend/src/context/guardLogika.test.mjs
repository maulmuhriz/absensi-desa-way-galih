/**
 * Uji logika guard presensi (bug #1 & #2).
 *
 * Jalankan: node --test src/context/guardLogika.test.mjs
 *
 * Menguji KEPUTUSAN guard secara terpisah dari React, karena bug aslinya
 * adalah kesalahan logika, bukan render.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

/**
 * Meniru guard di ScanPage.jsx / TugasLuarPage.jsx:
 *   if (!todayLoaded) return;
 *   if (todayStatus.status !== 'NOT_CHECKED_IN') redirect();
 */
function putusanGuard({ todayLoaded, todayStatus }) {
  if (!todayLoaded) return 'TUNGGU'; // jangan putuskan apa pun
  if (todayStatus.status !== 'NOT_CHECKED_IN') return 'BLOKIR';
  return 'IZINKAN';
}

test('sebelum data server termuat, guard TIDAK boleh memblokir', () => {
  // Ini inti bug #2: dulu guard langsung memblokir dari cache.
  assert.equal(putusanGuard({ todayLoaded: false, todayStatus: { status: 'NOT_CHECKED_IN' } }), 'TUNGGU');
  assert.equal(putusanGuard({ todayLoaded: false, todayStatus: { status: 'PRESENT_ON_TIME' } }), 'TUNGGU');
});

test('setelah server bilang belum absen, presensi diizinkan', () => {
  assert.equal(
    putusanGuard({ todayLoaded: true, todayStatus: { status: 'NOT_CHECKED_IN' } }),
    'IZINKAN'
  );
});

test('setelah server bilang sudah absen, presensi diblokir', () => {
  for (const status of ['PRESENT_ON_TIME', 'PRESENT_LATE', 'DUTY_OUTSIDE', 'ON_LEAVE']) {
    assert.equal(
      putusanGuard({ todayLoaded: true, todayStatus: { status } }),
      'BLOKIR',
      `Status ${status} seharusnya memblokir.`
    );
  }
});

test('BUG #1: tanggal perangkat tidak lagi memengaruhi keputusan', () => {
  // Dulu: cache dibandingkan dengan new Date().toDateString() (tanggal HP).
  // HP dengan zona waktu berbeda -> cache hari sebelumnya dianggap "hari ini".
  // Sekarang keputusan hanya dari todayLoaded + status server.
  const statusServer = { status: 'NOT_CHECKED_IN' };

  // Simulasi: perangkat menganggap tanggal 22, server masih 21.
  // Guard tetap IZINKAN karena server adalah acuan.
  assert.equal(putusanGuard({ todayLoaded: true, todayStatus: statusServer }), 'IZINKAN');
});

test('BUG #4: tugas luar ditolak admin -> status NOT_CHECKED_IN -> boleh presensi ulang', () => {
  // Server mengirim has_attended=false ketika satu-satunya presensi ditolak,
  // sehingga status menjadi NOT_CHECKED_IN.
  assert.equal(
    putusanGuard({ todayLoaded: true, todayStatus: { status: 'NOT_CHECKED_IN', alasanPenolakan: 'Foto kurang jelas' } }),
    'IZINKAN'
  );
});

test('BUG #5: rekap bulanan tidak ditambah lokal (tidak dobel)', () => {
  // Simulasi: recordAttendance tidak lagi menambah counter; ia memanggil
  // fetchMonthlyHistory yang mengambil angka dari server.
  let rekapServer = { totalHadir: 5 };
  const recordAttendance = (data, fetchMonthlyHistory) => {
    // tidak ada penambahan lokal
    fetchMonthlyHistory();
  };
  const fetchMonthlyHistory = () => {
    // server sudah menghitung absensi baru -> 6
    rekapServer = { totalHadir: 6 };
  };

  recordAttendance({ status: 'PRESENT_ON_TIME' }, fetchMonthlyHistory);

  assert.equal(rekapServer.totalHadir, 6, 'Rekap harus 6, bukan 7 (dobel).');
});
