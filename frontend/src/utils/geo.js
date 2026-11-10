/**
 * Koordinat Referensi Balai Desa Way Galih, Kab. Lampung Selatan
 * Default koordinat berdasarkan data uji lapangan / PRD
 */
export const DEFAULT_OFFICE_COORDINATES = {
  latitude: -5.372102,
  longitude: 105.328911,
  radiusMeters: 5000, // Toleransi radius default (5000m / 5km mencakup wilayah Desa Way Galih & uji coba)
  name: 'Balai Desa Way Galih',
};

/**
 * Menghitung jarak antara 2 titik koordinat bumi menggunakan Haversine Formula (dalam satuan meter)
 */
export function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371e3; // Radius bumi dalam meter
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Math.round(R * c); // Jarak dalam meter
}

/**
 * Mendapatkan posisi terkini perangkat menggunakan HTML5 Geolocation API
 */
export function getCurrentPosition(options = {}) {
  const defaultOptions = {
    enableHighAccuracy: true,
    timeout: 15000,
    maximumAge: 0,
    ...options,
  };

  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation tidak didukung oleh browser Anda'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          heading: position.coords.heading,
          speed: position.coords.speed,
          timestamp: position.timestamp,
        });
      },
      (error) => {
        let msg = 'Gagal mengambil lokasi GPS';
        switch (error.code) {
          case error.PERMISSION_DENIED:
            msg = 'Izin akses lokasi ditolak. Mohon aktifkan izin GPS di browser Anda.';
            break;
          case error.POSITION_UNAVAILABLE:
            msg = 'Informasi lokasi perangkat tidak tersedia.';
            break;
          case error.TIMEOUT:
            msg = 'Waktu permintaan lokasi habis (timeout). Silakan coba lagi.';
            break;
          default:
            msg = error.message || msg;
        }
        reject(new Error(msg));
      },
      defaultOptions
    );
  });
}

