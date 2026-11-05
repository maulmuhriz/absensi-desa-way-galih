import { useState, useEffect } from 'react';
import { formatJamWIB, formatTanggalLengkap } from '../utils/date';

export function useLiveClock() {
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  return {
    timeString: formatJamWIB(now),
    dateString: formatTanggalLengkap(now),
    rawDate: now,
  };
}

