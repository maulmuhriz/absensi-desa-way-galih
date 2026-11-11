import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Html5Qrcode } from 'html5-qrcode';
import { ArrowLeft, MapPin, Zap, CheckCircle2, AlertTriangle, QrCode, RotateCw } from 'lucide-react';
import { useGeolocation } from '../hooks/useGeolocation';
import { getFreshDeviceCoordinates } from '../utils/geo';
import { useAttendance } from '../context/AttendanceContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatJamWIB } from '../utils/date';
import api from '../services/api';

export default function ScanPage() {
  const navigate = useNavigate();
  const { hasRole } = useAuth();
  const { coords, distance, isValidLocation, loading: geoLoading, error: geoError, office, fetchLocation } = useGeolocation(true, true);
  const { recordAttendance, todayStatus, refreshTodayAttendance } = useAttendance();
  const { showToast } = useToast();

  const [scanSuccess, setScanSuccess] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [calibrating, setCalibrating] = useState(false);

  const scannerRef = useRef(null);
  const coordsRef = useRef(coords);
  const officeRef = useRef(office);
  const handleScanRef = useRef(null);

  useEffect(() => {
    coordsRef.current = coords;
  }, [coords]);

  useEffect(() => {
    officeRef.current = office;
  }, [office]);

  // Guard: Jika pegawai sudah melakukan presensi hari ini (apapun metodenya), kunci akses dan kembalikan ke beranda
  useEffect(() => {
    if (todayStatus.status !== 'NOT_CHECKED_IN') {
      showToast(
        `Anda sudah melakukan presensi hari ini (${todayStatus.method || 'QR/Tugas Luar'} pukul ${todayStatus.checkInTime || ''}). Presensi hanya dapat dilakukan 1 kali sehari.`,
        'info'
      );
      navigate('/', { replace: true });
    }
  }, [todayStatus, navigate, showToast]);

  // Handle successful attendance entry murni via server backend (Tanpa mock / fallback seed)
  const handleAttendanceSuccess = async (qrContent = 'WAY-GALIH-PRESENSI-2026') => {
    if (scanSuccess) return;

    // Selalu minta pembacaan GPS hardware perangkat terkini seketika (anti stale-closure & anti cache lama)
    let activeCoords = null;
    try {
      activeCoords = await getFreshDeviceCoordinates(6000);
    } catch {
      // Jika hardware satellite fix timeout sesaat, gunakan coordsRef jika usianya masih fresh (< 25 detik)
      const now = Date.now();
      if (coordsRef.current?.latitude && coordsRef.current?.freshAt && (now - coordsRef.current.freshAt < 25000)) {
        activeCoords = coordsRef.current;
      } else if (coordsRef.current?.latitude) {
        activeCoords = coordsRef.current;
      }
    }

    if (!activeCoords?.latitude || !activeCoords?.longitude) {
      showToast('Posisi GPS belum terdeteksi. Izinkan akses GPS dan pastikan lokasi perangkat aktif.', 'error');
      return;
    }

    setScanSuccess(true);
    if (navigator.vibrate) navigator.vibrate([100, 50, 100]);

    const lat = activeCoords.latitude;
    const lng = activeCoords.longitude;
    const akurasi = activeCoords.accuracy || null;

    try {
      const res = await api.post('/attendance/scan-qr', {
        latitude: lat,
        longitude: lng,
        akurasi_meter: akurasi,
        qr_code: qrContent,
      });

      const backendData = res.data?.data;
      const isLate = backendData?.status === 'terlambat';
      const status = isLate ? 'PRESENT_LATE' : 'PRESENT_ON_TIME';
      const waktu = backendData?.waktu ? backendData.waktu.slice(0, 5) + ' WIB' : formatJamWIB(new Date());

      recordAttendance({
        status,
        checkInTime: waktu,
        method: 'QR Code Kantor',
        notes: isLate ? 'Terlambat' : 'Tepat Waktu',
        location: {
          latitude: lat,
          longitude: lng,
          distance: distance || 0,
        },
        qrPayload: qrContent,
      });

      if (refreshTodayAttendance) refreshTodayAttendance();

      setTimeout(() => {
        showToast(
          res.data?.message || (isLate ? `Presensi masuk tercatat: Terlambat (${waktu})` : `Presensi masuk berhasil tepat waktu (${waktu})`),
          isLate ? 'warning' : 'success'
        );
        navigate('/');
      }, 1000);
    } catch (err) {
      setScanSuccess(false);
      const errMsg =
        err.response?.data?.message ||
        (err.response?.status === 409
          ? 'Anda sudah melakukan presensi hari ini.'
          : err.response?.status === 422
          ? 'Lokasi Anda di luar radius kantor atau QR Code tidak valid.'
          : 'Gagal memproses presensi QR ke server.');
      showToast(errMsg, 'error');
    }
  };

  useEffect(() => {
    handleScanRef.current = handleAttendanceSuccess;
  });

  // Quick calibration for Admin or local testing from anywhere
  const handleCalibrateOffice = async () => {
    if (!coords?.latitude || !coords?.longitude) {
      showToast('Menunggu koordinat GPS terkunci sebelum kalibrasi...', 'warning');
      return;
    }
    setCalibrating(true);
    try {
      await api.patch('/admin/office-settings', {
        latitude: coords.latitude,
        longitude: coords.longitude,
        radius_meter: office?.radiusMeters || 5000,
      });
      showToast('Titik kantor berhasil dikalibrasi ke lokasi saat ini!', 'success');
      await fetchLocation();
    } catch (err) {
      showToast('Gagal menyinkronkan titik kantor: ' + (err.response?.data?.message || err.message), 'error');
    } finally {
      setCalibrating(false);
    }
  };

  // Initialize html5-qrcode scanner
  useEffect(() => {
    let html5QrCode = null;
    const scannerId = 'qr-reader-viewport';

    const startScanner = async () => {
      try {
        html5QrCode = new Html5Qrcode(scannerId);
        scannerRef.current = html5QrCode;

        const config = {
          fps: 15,
          aspectRatio: 1.0,
        };

        await html5QrCode.start(
          { facingMode: 'environment' },
          config,
          (decodedText) => {
            // Stop scanning on detection & trigger latest scan handler via ref
            html5QrCode.stop().then(() => {
              if (handleScanRef.current) handleScanRef.current(decodedText);
            }).catch(() => {
              if (handleScanRef.current) handleScanRef.current(decodedText);
            });
          },
          () => {
            // Frame callback (ignore silent frame failures)
          }
        );
      } catch {
        setCameraError(
          'Tidak dapat mengakses kamera belakang. Izinkan akses kamera pada browser Anda.'
        );
      }
    };

    const timer = setTimeout(() => {
      startScanner();
    }, 300);

    return () => {
      clearTimeout(timer);
      if (scannerRef.current) {
        try {
          if (scannerRef.current.isScanning) {
            scannerRef.current.stop().catch(() => {});
          }
        } catch {
          // Ignore scanner cleanup error
        }
      }
    };
  }, []);

  // Toggle flash torch if supported
  const toggleTorch = async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.applyVideoConstraints({
          advanced: [{ torch: !torchOn }],
        });
        setTorchOn(!torchOn);
      } catch {
        showToast('Fitur lampu flash tidak didukung di perangkat ini', 'info');
      }
    }
  };

  const distanceText = distance !== null ? `${distance}m` : (geoLoading ? 'Mencari...' : '-');
  const officeName = office?.name || 'Balai Desa Way Galih';
  const officeRadius = office?.radiusMeters || 50;
  const isLocValid = isValidLocation;

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col justify-between p-4 relative overflow-hidden select-none">
      {/* Top Floating Success / Status Banner (Mockup Hal 13) */}
      {scanSuccess ? (
        <div className="absolute top-5 left-4 right-4 max-w-md mx-auto z-50 flex items-center justify-center gap-2 py-3 px-5 bg-emerald-900/95 border border-emerald-500 text-white rounded-2xl shadow-2xl backdrop-blur-md animate-in slide-in-from-top duration-300">
          <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0" />
          <span className="text-sm font-bold tracking-tight">
            Presensi Masuk Berhasil!
          </span>
        </div>
      ) : todayStatus.status !== 'NOT_CHECKED_IN' ? (
        <div className="absolute top-5 left-4 right-4 max-w-md mx-auto z-50 flex items-center justify-between gap-2 py-2.5 px-4 bg-emerald-950/90 border border-emerald-500/60 text-white rounded-2xl shadow-xl backdrop-blur-md animate-in slide-in-from-top duration-300">
          <div className="flex items-center gap-2 text-xs">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="font-semibold text-emerald-100">
              Presensi tercatat ({todayStatus.checkInTime || 'Hari ini'})
            </span>
          </div>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="px-3 py-1 bg-white/20 hover:bg-white/30 active:scale-95 text-white font-bold rounded-xl text-[10px] cursor-pointer shrink-0 transition-all"
          >
            Kembali
          </button>
        </div>
      ) : null}

      {/* TOP CONTROLS & GPS CHIP (Mockup Hal 13) */}
      <div className="flex items-center justify-between z-20 pt-2 w-full max-w-2xl mx-auto">
        {/* Back button */}
        <button
          type="button"
          onClick={() => navigate('/')}
          className="p-3 rounded-full bg-white/15 hover:bg-white/25 active:scale-95 backdrop-blur-md text-white transition-all cursor-pointer"
          title="Kembali ke Beranda"
        >
          <ArrowLeft className="w-5 h-5 stroke-[2.2]" />
        </button>

        {/* GPS Location Validation Chip */}
        <button
          type="button"
          onClick={() => fetchLocation()}
          disabled={geoLoading}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold backdrop-blur-md border transition-all cursor-pointer active:scale-95 ${
            geoLoading
              ? 'bg-amber-950/80 text-amber-300 border-amber-500/50'
              : isLocValid
              ? 'bg-emerald-950/80 text-emerald-300 border-emerald-500/50 hover:bg-emerald-900/80'
              : 'bg-red-950/80 text-red-300 border-red-500/50 hover:bg-red-900/80'
          }`}
          title="Klik untuk menyalakan GPS & memperbarui lokasi terkini"
        >
          <MapPin className={`w-3.5 h-3.5 shrink-0 ${geoLoading ? 'animate-bounce text-amber-300' : ''}`} />
          <span>
            {geoLoading
              ? 'Memperbarui GPS...'
              : geoError
              ? 'GPS Nonaktif (Klik untuk Aktifkan)'
              : `${officeName} • ${distanceText} ${isLocValid ? '(Di Dalam Radius)' : `(Maks ${officeRadius}m)`}`}
          </span>
          <RotateCw className={`w-3 h-3 text-white/70 ml-0.5 ${geoLoading ? 'animate-spin' : ''}`} />
        </button>

        {/* Torch / Flash button */}
        <button
          type="button"
          onClick={toggleTorch}
          className={`p-3 rounded-full backdrop-blur-md transition-all active:scale-95 cursor-pointer ${
            torchOn
              ? 'bg-amber-400 text-slate-900 shadow-md shadow-amber-400/30'
              : 'bg-white/15 hover:bg-white/25 text-white'
          }`}
          title="Nyalakan Lampu Senter"
        >
          <Zap className="w-5 h-5 stroke-[2.2]" />
        </button>
      </div>

      {/* CAMERA VIEWFINDER & OVERLAY (Mockup Hal 7 & 13) */}
      <div className="relative my-auto flex flex-col items-center justify-center w-full max-w-sm mx-auto">
        <div className="relative w-[280px] h-[280px] flex items-center justify-center">
          {/* Active html5-qrcode video element */}
          <div
            id="qr-reader-viewport"
            className="w-[280px] h-[280px] rounded-3xl overflow-hidden bg-black/60 shadow-2xl relative flex items-center justify-center border border-white/10"
          >
            {cameraError && (
              <div className="p-4 text-center text-xs text-slate-300 space-y-2 z-10">
                <AlertTriangle className="w-8 h-8 text-amber-400 mx-auto" />
                <p className="font-semibold">{cameraError}</p>
              </div>
            )}
          </div>

          {/* Custom Green Viewfinder Frame with Rounded Corners */}
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            {/* 4 Corner Markers presisi di setiap sudut */}
            <div className="absolute top-0 left-0 w-11 h-11 border-t-[5px] border-l-[5px] border-emerald-400 rounded-tl-3xl drop-shadow-[0_0_10px_rgba(52,211,153,0.9)]"></div>
            <div className="absolute top-0 right-0 w-11 h-11 border-t-[5px] border-r-[5px] border-emerald-400 rounded-tr-3xl drop-shadow-[0_0_10px_rgba(52,211,153,0.9)]"></div>
            <div className="absolute bottom-0 left-0 w-11 h-11 border-b-[5px] border-l-[5px] border-emerald-400 rounded-bl-3xl drop-shadow-[0_0_10px_rgba(52,211,153,0.9)]"></div>
            <div className="absolute bottom-0 right-0 w-11 h-11 border-b-[5px] border-r-[5px] border-emerald-400 rounded-br-3xl drop-shadow-[0_0_10px_rgba(52,211,153,0.9)]"></div>

            {/* Laser Scanning Beam Animation yang bergerak naik-turun */}
            <div className="w-[88%] h-0.5 bg-gradient-to-r from-transparent via-emerald-400 to-transparent shadow-[0_0_12px_#34d399] animate-scan-laser"></div>
          </div>
        </div>

        {/* Viewfinder Guidance Label (Mockup Hal 7 & 13) */}
        <div className="mt-5 px-5 py-2.5 rounded-2xl bg-black/60 backdrop-blur-md border border-white/10 text-center max-w-xs space-y-1">
          <p className="text-xs text-slate-200 font-medium leading-relaxed">
            Posisikan QR Code presensi masuk di dalam kotak
          </p>
          <div className="flex items-center justify-center gap-1.5 text-[10px] text-emerald-400 font-mono">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>
              {coords?.latitude
                ? `GPS: ${coords.latitude.toFixed(6)}, ${coords.longitude.toFixed(6)}`
                : 'Mendeteksi sinyal GPS...'}
            </span>
          </div>
        </div>

        {/* Quick Calibration Action for Admin or Localhost Testing */}
        {(hasRole('Admin') || (typeof window !== 'undefined' && window.location.hostname === 'localhost')) && coords && (
          <div className="mt-3 px-3.5 py-2 rounded-2xl bg-amber-950/80 border border-amber-500/50 backdrop-blur-md text-center max-w-xs flex items-center justify-between gap-2 shadow-lg">
            <span className="text-amber-200 text-[11px] text-left leading-tight">
              {isLocValid ? `Radius ${officeRadius}m aktif` : `Jarak ${distanceText} dari titik lama`}
            </span>
            <button
              type="button"
              onClick={handleCalibrateOffice}
              disabled={calibrating}
              className="px-2.5 py-1 bg-amber-400 hover:bg-amber-300 active:scale-95 text-slate-900 font-bold rounded-xl text-[10px] shrink-0 cursor-pointer shadow-xs disabled:opacity-50 transition-all"
            >
              {calibrating ? 'Menyimpan...' : 'Sinkronkan Titik Kantor'}
            </button>
          </div>
        )}
      </div>

      {/* BOTTOM STATUS (Mockup Hal 13) */}
      <div className="space-y-4 pb-6 z-20 text-center">
        {/* Status text */}
        <div className="flex items-center justify-center gap-2 text-xs font-medium text-slate-300">
          <QrCode className="w-4 h-4 text-emerald-400" />
          <span>Mencari QR Code Presensi...</span>
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
        </div>
      </div>
    </div>
  );
}
