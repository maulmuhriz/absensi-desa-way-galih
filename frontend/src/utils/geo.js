/**
 * Utilitas Geolokasi & Geofencing Presensi Pemerintah Desa Way Galih
 * Menggunakan formula Haversine geodesik IUGG (WGS-84 Mean Earth Radius)
 * dan Multi-Sample GPS Stabilization untuk mencegah noise/drifting pada perangkat mobile.
 */

// IUGG Mean Earth Radius (WGS-84 Sphere) yang presisi untuk garis lintang Indonesia
const EARTH_RADIUS_METERS = 6371008.8;

/**
 * Koordinat kantor TIDAK lagi di-hardcode di sini.
 *
 * Sebelumnya ada DEFAULT_OFFICE_COORDINATES (-5.359050, 105.300137, 150 m) yang
 * ikut ter-bundle ke JavaScript produksi. Nilai itu hanya dipakai sebagai
 * tampilan sementara sebelum API termuat, tetapi membuat sumber kebenaran
 * menjadi ganda dan bisa menyesatkan bila admin mengubah titik kantor.
 *
 * Sekarang sumber kebenaran tunggal adalah GET /api/office/active.
 */
export const OFFICE_SETTINGS_CACHE_KEY = 'office_settings_cache';

/**
 * Menghitung jarak geodesik antara 2 titik koordinat bumi menggunakan Formula Haversine
 * @returns {number} Jarak dalam satuan meter (presisi 1 angka desimal)
 */
export function calculateDistance(lat1, lon1, lat2, lon2) {
  if (
    typeof lat1 !== 'number' ||
    typeof lon1 !== 'number' ||
    typeof lat2 !== 'number' ||
    typeof lon2 !== 'number' ||
    Number.isNaN(lat1) ||
    Number.isNaN(lon1) ||
    Number.isNaN(lat2) ||
    Number.isNaN(lon2)
  ) {
    return 0;
  }

  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  const distanceMeters = EARTH_RADIUS_METERS * c;
  return parseFloat(distanceMeters.toFixed(1));
}

/**
 * Menghitung apakah pengguna berada dalam radius kantor.
 *
 * PENTING: fungsi ini TIDAK lagi menghitung buffer sendiri. Nilai
 * `radiusEfektifMeters` berasal dari backend (GET /api/office/active ->
 * radius_efektif_m), yang sudah mencakup buffer GPS server
 * (AttendanceService::MAX_GPS_BUFFER_METERS).
 *
 * Sebelumnya fungsi ini memakai `radius + min(akurasi, 50)`, sementara backend
 * memakai `radius + 15`. Akibatnya pada jarak 170-200 m layar menampilkan
 * "✓ Dalam radius kantor" tetapi server menolak, sehingga presensi sah gagal.
 *
 * @param {number} distance Jarak sebenarnya dari kantor (meter)
 * @param {number} radiusEfektifMeters Batas efektif dari server (meter)
 * @returns {boolean}
 */
export function isWithinOfficeRadius(distance, radiusEfektifMeters) {
  if (typeof distance !== 'number' || Number.isNaN(distance)) return false;
  if (typeof radiusEfektifMeters !== 'number' || Number.isNaN(radiusEfektifMeters)) {
    return false;
  }

  // Toleransi pembulatan 0.5 m agar hasil Haversine frontend (1 desimal) dan
  // backend (2 desimal) tidak berbeda tepat di batas.
  return distance <= radiusEfektifMeters + 0.5;
}

/**
 * Jarak efektif hanya untuk keperluan tampilan.
 *
 * Sengaja TIDAK lagi mengurangi separuh akurasi, karena nilai itu tidak dipakai
 * backend dan bisa menyesatkan. Yang ditampilkan adalah jarak sebenarnya.
 */
export function getEffectiveDistance(distance) {
  if (distance === null || distance === undefined) return null;
  return parseFloat(Number(distance).toFixed(1));
}

/**
 * Konfigurasi Geolocation default
 */
const GPS_OPTIONS = {
  enableHighAccuracy: true,
  timeout: 10000,
  maximumAge: 0, // Matikan cache peramban, paksa sinyal hardware satelit terkini
};

/**
 * Mendapatkan posisi tunggal perangkat
 */
export function getCurrentPosition(customOptions = {}) {
  const options = { ...GPS_OPTIONS, ...customOptions };

  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation tidak didukung oleh browser ini'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy ? parseFloat(position.coords.accuracy.toFixed(1)) : null,
          heading: position.coords.heading,
          speed: position.coords.speed,
          timestamp: position.timestamp || Date.now(),
          freshAt: Date.now(),
        });
      },
      (error) => {
        let msg = 'Gagal membaca sensor GPS';
        switch (error.code) {
          case error.PERMISSION_DENIED:
            msg = 'Izin akses lokasi ditolak. Mohon izinkan GPS di peramban web Anda.';
            break;
          case error.POSITION_UNAVAILABLE:
            msg = 'Sinyal lokasi perangkat tidak tersedia. Pastikan GPS HP aktif.';
            break;
          case error.TIMEOUT:
            msg = 'Waktu pencarian satelit GPS habis (timeout). Silakan coba lagi.';
            break;
          default:
            msg = error.message || msg;
        }
        reject(new Error(msg));
      },
      options
    );
  });
}

/**
 * Memaksa pembacaan GPS hardware satelit segar (Fresh GPS reading)
 */
export async function getFreshDeviceCoordinates(timeoutMs = 8000) {
  return getCurrentPosition({ timeout: timeoutMs, maximumAge: 0, enableHighAccuracy: true });
}

/**
 * Multi-sample GPS Stabilization / Averaging
 * Mengambil beberapa sample pembacaan sinyal GPS secara beruntun dan memilih posisi
 * dengan nilai ketidakpastian (accuracy) paling presisi.
 * Sangat penting untuk kalibrasi kantor desa agar tidak meleset dari lokasi fisik.
 *
 * @param {number} samplesCount Jumlah sample yang diambil (default 3)
 * @param {Function} onProgress Callback progress (sampleIdx, total)
 * @returns {Promise<{latitude: number, longitude: number, accuracy: number}>}
 */
export async function getAccuratePositionMultiSample(samplesCount = 3, onProgress = null) {
  if (!navigator.geolocation) {
    throw new Error('Geolocation tidak didukung oleh browser Anda');
  }

  const collected = [];

  for (let i = 0; i < samplesCount; i++) {
    if (onProgress) onProgress(i + 1, samplesCount);
    try {
      const pos = await getCurrentPosition({
        enableHighAccuracy: true,
        timeout: 6000,
        maximumAge: 0,
      });
      collected.push(pos);
    } catch (err) {
      // Jika salah satu sample timeout tapi sudah ada sample sebelumnya, abaikan error individual
      if (collected.length === 0 && i === samplesCount - 1) {
        throw err;
      }
    }
    // Delay singkat antar sample agar chipset GPS beradaptasi
    if (i < samplesCount - 1) {
      await new Promise((r) => setTimeout(r, 400));
    }
  }

  if (collected.length === 0) {
    throw new Error('Gagal mendapatkan sinyal GPS yang memadai.');
  }

  // Urutkan berdasarkan akurasi terbaik (accuracy terkecil = paling presisi)
  collected.sort((a, b) => (a.accuracy || 999) - (b.accuracy || 999));

  // Ambil sample dengan akurasi terbaik
  const bestSample = collected[0];

  // Jika ada beberapa sample dengan akurasi bagus (< 20m), hitung rata-rata tertimbang
  const goodSamples = collected.filter((s) => (s.accuracy || 999) <= 25);
  if (goodSamples.length > 1) {
    const avgLat = goodSamples.reduce((sum, s) => sum + s.latitude, 0) / goodSamples.length;
    const avgLng = goodSamples.reduce((sum, s) => sum + s.longitude, 0) / goodSamples.length;
    const minAcc = Math.min(...goodSamples.map((s) => s.accuracy || 15));
    return {
      latitude: parseFloat(avgLat.toFixed(8)),
      longitude: parseFloat(avgLng.toFixed(8)),
      accuracy: parseFloat(minAcc.toFixed(1)),
      freshAt: Date.now(),
    };
  }

  return {
    latitude: parseFloat(bestSample.latitude.toFixed(8)),
    longitude: parseFloat(bestSample.longitude.toFixed(8)),
    accuracy: bestSample.accuracy,
    freshAt: Date.now(),
  };
}
