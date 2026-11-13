import { useState, useEffect, useCallback, useRef } from 'react';
import {
  calculateDistance,
  isWithinOfficeRadius,
  getEffectiveDistance,
  getFreshDeviceCoordinates,
  DEFAULT_OFFICE_COORDINATES,
} from '../utils/geo';
import api from '../services/api';

/**
 * Hook Geolocation Presensi Way Galih
 * Menghubungkan pembacaan GPS satelit real-time dengan titik batas kantor desa aktif dari database.
 */
export function useGeolocation(autoFetch = false, liveWatch = true) {
  const [coords, setCoords] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [distance, setDistance] = useState(null);
  const [effectiveDistance, setEffectiveDistanceState] = useState(null);
  const [isValidLocation, setIsValidLocation] = useState(false);
  
  // Ambil cache lokasi kantor terbaru dari storage lokal jika ada
  const [office, setOffice] = useState(() => {
    try {
      const cached = localStorage.getItem('office_settings_cache');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (typeof parsed?.latitude === 'number' && typeof parsed?.longitude === 'number') {
          return parsed;
        }
      }
    } catch {
      // Abaikan jika parse gagal
    }
    return {
      latitude: DEFAULT_OFFICE_COORDINATES.latitude,
      longitude: DEFAULT_OFFICE_COORDINATES.longitude,
      radiusMeters: DEFAULT_OFFICE_COORDINATES.radiusMeters,
      name: DEFAULT_OFFICE_COORDINATES.name,
    };
  });

  const watchIdRef = useRef(null);
  const officeRef = useRef(office);
  const coordsRef = useRef(null);

  useEffect(() => {
    officeRef.current = office;
  }, [office]);

  useEffect(() => {
    coordsRef.current = coords;
  }, [coords]);

  // Evaluasi jarak dan status validitas lokasi
  const evaluateDistance = useCallback((posCoords, targetOffice = null) => {
    if (!posCoords || typeof posCoords.latitude !== 'number' || typeof posCoords.longitude !== 'number') {
      return null;
    }

    const currentOffice = targetOffice || officeRef.current || DEFAULT_OFFICE_COORDINATES;
    const rawDistance = calculateDistance(
      posCoords.latitude,
      posCoords.longitude,
      currentOffice.latitude,
      currentOffice.longitude
    );

    const effDist = getEffectiveDistance(rawDistance, posCoords.accuracy);
    const valid = isWithinOfficeRadius(rawDistance, currentOffice.radiusMeters, posCoords.accuracy);

    setDistance(rawDistance);
    setEffectiveDistanceState(effDist);
    setIsValidLocation(valid);

    return { rawDistance, effDist, valid };
  }, []);

  // 1. Ambil konfigurasi lokasi kantor aktif dari database backend secara anti-cache
  const fetchOfficeSettings = useCallback(async () => {
    try {
      // Tambahkan query timestamp _t dan header no-cache agar mobile browser tidak memakai cache lama
      const res = await api.get('/office/active', {
        params: { _t: Date.now() },
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache',
        },
      });

      if (res.data?.success && res.data?.data) {
        const d = res.data.data;
        const newOffice = {
          latitude: parseFloat(d.latitude),
          longitude: parseFloat(d.longitude),
          radiusMeters: parseInt(d.radius_meter, 10) || 150,
          name: d.nama || 'Balai Desa Way Galih',
          updatedAt: d.updated_at,
        };

        const prev = officeRef.current;
        const hasChanged =
          !prev ||
          prev.latitude !== newOffice.latitude ||
          prev.longitude !== newOffice.longitude ||
          prev.radiusMeters !== newOffice.radiusMeters ||
          prev.updatedAt !== newOffice.updatedAt;

        if (hasChanged) {
          setOffice(newOffice);
          officeRef.current = newOffice;
          try {
            localStorage.setItem('office_settings_cache', JSON.stringify(newOffice));
          } catch {
            // ignore
          }

          // Perbarui jarak terhadap posisi GPS live terkini jika tersedia
          if (coordsRef.current) {
            evaluateDistance(coordsRef.current, newOffice);
          }
        }

        return newOffice;
      }
    } catch {
      // Gunakan nilai yang ada jika offline
    }
    return null;
  }, [evaluateDistance]);

  // Fungsi sinkronisasi langsung jika response server menyediakan data kantor terbaru
  const updateOfficeDirectly = useCallback((officeData) => {
    if (!officeData) return;
    const lat = parseFloat(officeData.latitude ?? officeData.lat);
    const lng = parseFloat(officeData.longitude ?? officeData.lng);
    const radius = parseInt(officeData.radius_meter ?? officeData.radiusMeters ?? officeData.radius_maks_m, 10) || 150;

    if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
      const newOffice = {
        latitude: lat,
        longitude: lng,
        radiusMeters: radius,
        name: officeData.nama || officeData.name || 'Balai Desa Way Galih',
        updatedAt: officeData.updated_at,
      };

      setOffice(newOffice);
      officeRef.current = newOffice;
      try {
        localStorage.setItem('office_settings_cache', JSON.stringify(newOffice));
      } catch {
        // ignore
      }

      if (coordsRef.current) {
        evaluateDistance(coordsRef.current, newOffice);
      }
    }
  }, [evaluateDistance]);

  // 2. Minta posisi satelit terkini secara instan (on-demand refresh)
  const fetchLocation = useCallback(
    async (customOffice = null, refreshOffice = true) => {
      setLoading(true);
      setError(null);

      let targetOffice = customOffice || officeRef.current || office;

      // Segarkan koordinat kantor terlebih dahulu dari server jika diminta
      if (refreshOffice) {
        try {
          const fresh = await fetchOfficeSettings();
          if (fresh) targetOffice = fresh;
        } catch {
          // ignore
        }
      }

      try {
        const freshPos = await getFreshDeviceCoordinates(9000);
        setCoords(freshPos);
        const evalResult = evaluateDistance(freshPos, targetOffice);

        setLoading(false);
        return {
          pos: freshPos,
          dist: evalResult?.rawDistance ?? null,
          isValid: evalResult?.valid ?? false,
        };
      } catch (err) {
        setError(err.message || 'Gagal mendeteksi lokasi GPS');
        setLoading(false);
        return { error: err.message };
      }
    },
    [office, evaluateDistance, fetchOfficeSettings]
  );

  // Inisialisasi awal saat hook di-mount
  useEffect(() => {
    let isMounted = true;

    async function init() {
      const activeOffice = await fetchOfficeSettings();
      if (isMounted && autoFetch) {
        await fetchLocation(activeOffice || undefined, false);
      }
    }
    init();

    return () => {
      isMounted = false;
    };
  }, [autoFetch, fetchOfficeSettings, fetchLocation]);

  // 3. Auto-sync polling lintas perangkat & reaktif saat layar ponsel aktif
  useEffect(() => {
    if (!liveWatch) return;

    // Polling setiap 5 detik agar ketika Admin memperbarui koordinat, seluruh perangkat pegawai langsung tersinkron
    const intervalId = setInterval(() => {
      fetchOfficeSettings();
    }, 5000);

    // Auto-sync instan saat tab dibuka kembali atau layar ponsel dinyalakan
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        fetchOfficeSettings();
      }
    };

    window.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleVisibilityOrFocus);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleVisibilityOrFocus);
    };
  }, [liveWatch, fetchOfficeSettings]);

  // 4. Live Watch Position stream untuk pelacakan pergerakan pengguna secara kontinyu
  useEffect(() => {
    if (!liveWatch || !navigator.geolocation) return;

    const options = {
      enableHighAccuracy: true,
      timeout: 12000,
      maximumAge: 0,
    };

    const id = navigator.geolocation.watchPosition(
      (position) => {
        const pos = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy ? parseFloat(position.coords.accuracy.toFixed(1)) : null,
          heading: position.coords.heading,
          speed: position.coords.speed,
          timestamp: position.timestamp || Date.now(),
          freshAt: Date.now(),
        };

        setCoords(pos);
        evaluateDistance(pos);
        setError(null);
      },
      (err) => {
        if (!coordsRef.current) {
          setError(err.message || 'Mencari sinyal GPS...');
        }
      },
      options
    );

    watchIdRef.current = id;

    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, [liveWatch, evaluateDistance]);

  return {
    coords,
    distance,
    effectiveDistance,
    isValidLocation,
    loading,
    error,
    office,
    fetchLocation,
    fetchOfficeSettings,
    updateOfficeDirectly,
  };
}
