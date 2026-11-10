import { useState, useEffect, useCallback, useRef } from 'react';
import { calculateDistance, DEFAULT_OFFICE_COORDINATES } from '../utils/geo';
import api from '../services/api';

export function useGeolocation(autoFetch = false, liveWatch = true) {
  const [coords, setCoords] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [distance, setDistance] = useState(null);
  const [isValidLocation, setIsValidLocation] = useState(false);
  const [office, setOffice] = useState({
    latitude: DEFAULT_OFFICE_COORDINATES.latitude,
    longitude: DEFAULT_OFFICE_COORDINATES.longitude,
    radiusMeters: DEFAULT_OFFICE_COORDINATES.radiusMeters,
    name: DEFAULT_OFFICE_COORDINATES.name,
  });

  const watchIdRef = useRef(null);

  const officeRef = useRef(office);
  useEffect(() => {
    officeRef.current = office;
  }, [office]);

  // 1. Fetch active office location from database
  const fetchOfficeSettings = useCallback(async () => {
    try {
      const res = await api.get('/office/active');
      if (res.data?.success && res.data?.data) {
        const d = res.data.data;
        const newOffice = {
          latitude: parseFloat(d.latitude),
          longitude: parseFloat(d.longitude),
          radiusMeters: parseInt(d.radius_meter, 10) || 5000,
          name: d.nama || 'Balai Desa Way Galih',
        };
        setOffice(newOffice);
        officeRef.current = newOffice;
        return newOffice;
      }
    } catch {
      // Fallback to defaults if network fails
    }
    return null;
  }, []);

  // Update distance calculation based on coords and office target
  const updateDistance = useCallback((posCoords, customOffice = null) => {
    if (!posCoords || typeof posCoords.latitude !== 'number') return;
    const currentOffice = customOffice || officeRef.current || DEFAULT_OFFICE_COORDINATES;
    const dist = calculateDistance(
      posCoords.latitude,
      posCoords.longitude,
      currentOffice.latitude,
      currentOffice.longitude
    );
    setDistance(dist);
    const isLocal = typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
    setIsValidLocation(dist <= currentOffice.radiusMeters || isLocal);
    return dist;
  }, []);

  // Request fresh high-accuracy GPS position immediately
  const fetchLocation = useCallback(async (customOffice = null) => {
    setLoading(true);
    setError(null);

    const targetOffice = customOffice || office;

    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        const errMsg = 'Geolocation tidak didukung oleh browser Anda';
        setError(errMsg);
        setLoading(false);
        resolve({ error: errMsg });
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const pos = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
            heading: position.coords.heading,
            speed: position.coords.speed,
            timestamp: position.timestamp,
          };
          setCoords(pos);
          const dist = calculateDistance(
            pos.latitude,
            pos.longitude,
            targetOffice.latitude,
            targetOffice.longitude
          );
          setDistance(dist);
          setIsValidLocation(dist <= targetOffice.radiusMeters);
          setLoading(false);
          resolve({ pos, dist, isValid: dist <= targetOffice.radiusMeters });
        },
        (err) => {
          let msg = 'Gagal mengambil lokasi GPS';
          switch (err.code) {
            case err.PERMISSION_DENIED:
              msg = 'Izin akses lokasi ditolak. Mohon aktifkan GPS di browser Anda.';
              break;
            case err.POSITION_UNAVAILABLE:
              msg = 'Informasi sinyal GPS tidak tersedia. Pastikan GPS HP aktif.';
              break;
            case err.TIMEOUT:
              msg = 'Permintaan sinyal GPS habis waktu (timeout). Sedang mencoba lagi...';
              break;
            default:
              msg = err.message || msg;
          }
          setError(msg);
          setLoading(false);
          resolve({ error: msg });
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0, // Force hardware GPS, no cached coordinates
        }
      );
    });
  }, [office]);

  // On mount: fetch active office coordinates and trigger immediate GPS request
  useEffect(() => {
    let isMounted = true;

    async function init() {
      const activeOffice = await fetchOfficeSettings();
      if (isMounted && autoFetch) {
        fetchLocation(activeOffice || undefined);
      }
    }
    init();

    return () => {
      isMounted = false;
    };
  }, [autoFetch, fetchOfficeSettings, fetchLocation]);

  // Live Watch Position stream
  useEffect(() => {
    if (!liveWatch || !navigator.geolocation) return;

    const options = {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 0,
    };

    const id = navigator.geolocation.watchPosition(
      (position) => {
        const pos = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          heading: position.coords.heading,
          speed: position.coords.speed,
          timestamp: position.timestamp,
        };
        setCoords(pos);
        updateDistance(pos);
        setError(null);
      },
      (err) => {
        if (!coords) {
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
  }, [liveWatch, updateDistance]);

  return {
    coords,
    distance,
    isValidLocation,
    loading,
    error,
    office,
    fetchLocation,
  };
}
