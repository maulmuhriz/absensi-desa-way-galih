/**
 * Uji kesesuaian keputusan radius frontend vs backend.
 *
 * Jalankan: node --test src/utils/geo.test.mjs
 *
 * Test ini mengunci perilaku `isWithinOfficeRadius` agar SELALU memakai batas
 * efektif dari server, dan tidak lagi menghitung buffer sendiri dari `accuracy`.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isWithinOfficeRadius, getEffectiveDistance, calculateDistance } from './geo.js';

const RADIUS_MENTAH = 150;
const BUFFER_SERVER = 15; // AttendanceService::MAX_GPS_BUFFER_METERS
const RADIUS_EFEKTIF = RADIUS_MENTAH + BUFFER_SERVER; // 165

test('menerima titik di dalam batas efektif', () => {
  assert.equal(isWithinOfficeRadius(160, RADIUS_EFEKTIF), true);
});

test('menerima titik tepat di batas efektif', () => {
  assert.equal(isWithinOfficeRadius(165, RADIUS_EFEKTIF), true);
});

test('menolak titik di luar batas efektif', () => {
  assert.equal(isWithinOfficeRadius(166, RADIUS_EFEKTIF), false);
  assert.equal(isWithinOfficeRadius(170, RADIUS_EFEKTIF), false);
  assert.equal(isWithinOfficeRadius(200, RADIUS_EFEKTIF), false);
});

test('BUKTI BUG LAMA: 170-200 m harus DITOLAK walau akurasi GPS buruk', () => {
  // Dulu isWithinOfficeRadius(180, 150, 50) === true  -> layar hijau, server tolak.
  // Sekarang fungsi tidak lagi menerima parameter accuracy, jadi tidak mungkin
  // memperlebar batas dari sisi klien.
  assert.equal(isWithinOfficeRadius(180, RADIUS_EFEKTIF), false);
  assert.equal(isWithinOfficeRadius(200, RADIUS_EFEKTIF), false);

  // Signature hanya 2 argumen: argumen ketiga tidak berpengaruh.
  assert.equal(isWithinOfficeRadius(180, RADIUS_EFEKTIF, 500), false);
});

test('tanpa batas efektif dari server, jangan menebak (anggap tidak valid)', () => {
  assert.equal(isWithinOfficeRadius(10, undefined), false);
  assert.equal(isWithinOfficeRadius(10, null), false);
  assert.equal(isWithinOfficeRadius(10, NaN), false);
  assert.equal(isWithinOfficeRadius(NaN, RADIUS_EFEKTIF), false);
});

test('jarak efektif = jarak sebenarnya, tidak dikurangi akurasi', () => {
  assert.equal(getEffectiveDistance(180), 180);
  assert.equal(getEffectiveDistance(180.44), 180.4);
  assert.equal(getEffectiveDistance(null), null);
});

test('Haversine frontend selaras dengan backend pada titik uji yang sama', () => {
  // Kantor Way Galih
  const officeLat = -5.35905;
  const officeLng = 105.300137;

  // ~165 m ke utara. Signature: calculateDistance(lat1, lon1, lat2, lon2)
  const titikLat = officeLat + 165 / 111320;
  const d = calculateDistance(titikLat, officeLng, officeLat, officeLng);

  assert.ok(Math.abs(d - 165) < 1.5, `Jarak terhitung ${d} m, seharusnya ~165 m`);
});
