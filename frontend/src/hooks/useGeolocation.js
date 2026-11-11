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
  const [office, setOffice] = useState({
    latitude: DEFAULT_OFFICE_COORDINATES.latitude,
    longitude: DEFAULT_OFFICE_COORDINATES.longitude,
    radiusMeters: DEFAULT_OFFICE_COORDINATES.radiusMeters,
    name: DEFAULT_OFFICE_COORDINATES.name,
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

  // 1. Ambil konfigurasi lokasi kantor aktif dari database backend
  const fetchOfficeSettings = useCallback(async () => {
    try {
      const res = await api.get('/office/active');
      if (res.data?.success && res.data?.data) {
        const d = res.data.data;
        const newOffice = {
          latitude: parseFloat(d.latitude),
          longitude: parseFloat(d.longitude),
          radiusMeters: parseInt(d.radius_meter, 10) || 50,
          name: d.nama || 'Balai Desa Way Galih',
        };
        setOffice(newOffice);
        officeRef.current = newOffice;

        // Jika koordinat perangkat sudah tersedia, langsung perbarui jarak terhadap kantor terbaru
        if (coordsRef.current) {
          evaluateDistance(coordsRef.current, newOffice);
        }

        return newOffice;
      }
    } catch {
      // Menggunakan fallback DEFAULT_OFFICE_COORDINATES bila jaringan gagal
    }
    return null;
  }, [evaluateDistance]);

  // 2. Minta posisi satelit terkini secara instan (on-demand refresh)
  const fetchLocation = useCallback(
    async (customOffice = null) => {
      setLoading(true);
      setError(null);

      const targetOffice = customOffice || officeRef.current || office;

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
    [office, evaluateDistance]
  );

  // Inisialisasi awal saat hook di-mount
  useEffect(() => {
    let isMounted = true;

    async function init() {
      const activeOffice = await fetchOfficeSettings();
      if (isMounted && autoFetch) {
        await fetchLocation(activeOffice || undefined);
      }
    }
    init();

    return () => {
      isMounted = false;
    };
  }, [autoFetch, fetchOfficeSettings, fetchLocation]);

  // 3. Live Watch Position stream untuk pelacakan pergerakan pengguna secara kontinyu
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
  };
}
