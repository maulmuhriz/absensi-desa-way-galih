import { useState, useEffect, useCallback } from 'react';
import { getCurrentPosition, calculateDistance, DEFAULT_OFFICE_COORDINATES } from '../utils/geo';

export function useGeolocation(autoFetch = false) {
  const [coords, setCoords] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [distance, setDistance] = useState(null);
  const [isValidLocation, setIsValidLocation] = useState(false);

  const fetchLocation = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const pos = await getCurrentPosition();
      setCoords(pos);

      // Hitung jarak ke titik kantor desa
      const dist = calculateDistance(
        pos.latitude,
        pos.longitude,
        DEFAULT_OFFICE_COORDINATES.latitude,
        DEFAULT_OFFICE_COORDINATES.longitude
      );
      setDistance(dist);
      setIsValidLocation(dist <= DEFAULT_OFFICE_COORDINATES.radiusMeters);
      setLoading(false);
      return { pos, dist, isValid: dist <= DEFAULT_OFFICE_COORDINATES.radiusMeters };
    } catch (err) {
      setError(err.message);
      setLoading(false);
      return { error: err.message };
    }
  }, []);

  useEffect(() => {
    if (autoFetch) {
      fetchLocation();
    }
  }, [autoFetch, fetchLocation]);

  return {
    coords,
    distance,
    isValidLocation,
    loading,
    error,
    fetchLocation,
  };
}

