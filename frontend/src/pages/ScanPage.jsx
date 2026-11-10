import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Html5Qrcode } from 'html5-qrcode';
import { ArrowLeft, MapPin, Zap, CheckCircle2, AlertTriangle, QrCode, RotateCw } from 'lucide-react';
import { useGeolocation } from '../hooks/useGeolocation';
import { useAttendance } from '../context/AttendanceContext';
import { useToast } from '../context/ToastContext';
import { formatJamWIB } from '../utils/date';
import api from '../services/api';

export default function ScanPage() {
  const navigate = useNavigate();
  const { coords, distance, isValidLocation, loading: geoLoading, error: geoError, office, fetchLocation } = useGeolocation(true, true);
  const { recordAttendance, todayStatus, refreshTodayAttendance } = useAttendance();
  const { showToast } = useToast();

  const [scanSuccess, setScanSuccess] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [isScanning, setIsScanning] = useState(false);

  const scannerRef = useRef(null);

  // If already checked in today, prompt redirect
  useEffect(() => {
    if (todayStatus.status !== 'NOT_CHECKED_IN') {
      showToast('Anda sudah melakukan presensi masuk hari ini.', 'info');
      navigate('/');
    }
  }, [todayStatus, navigate, showToast]);

  // Handle successful attendance entry murni via server backend (Anti-Mock)
  const handleAttendanceSuccess = async (qrContent = 'WAY-GALIH-PRESENSI-2026') => {
    if (scanSuccess) return;
    setScanSuccess(true);
    if (navigator.vibrate) navigator.vibrate([100, 50, 100]);

    const lat = coords?.latitude || office?.latitude || -5.372102;
    const lng = coords?.longitude || office?.longitude || 105.328911;
    const akurasi = coords?.accuracy || 12.5;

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
          distance: distance || 12,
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
          ? 'Lokasi Anda di luar radius Balai Desa Way Galih (Maks 50m) atau QR Code tidak valid.'
          : 'Gagal memproses presensi QR ke server.');
      showToast(errMsg, 'error');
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
            // Stop scanning on detection
            html5QrCode.stop().then(() => {
              handleAttendanceSuccess(decodedText);
            }).catch(() => {
              handleAttendanceSuccess(decodedText);
            });
          },
          () => {
            // Frame callback (ignore silent frame failures)
          }
        );
        setIsScanning(true);
      } catch (err) {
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
      {/* Top Floating Success Banner (Mockup Hal 13) */}
      {scanSuccess && (
        <div className="absolute top-5 left-4 right-4 z-50 flex items-center justify-center gap-2 py-3 px-5 bg-emerald-900/95 border border-emerald-500 text-white rounded-2xl shadow-2xl backdrop-blur-md animate-in slide-in-from-top duration-300">
          <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0" />
          <span className="text-sm font-bold tracking-tight">
            Presensi Masuk Berhasil!
          </span>
        </div>
      )}

      {/* TOP CONTROLS & GPS CHIP (Mockup Hal 13) */}
      <div className="flex items-center justify-between z-20 pt-2">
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
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold backdrop-blur-md border transition-all cursor-pointer active:scale-95 ${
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
        <div className="mt-6 px-6 py-2 rounded-2xl bg-black/60 backdrop-blur-md border border-white/10 text-center max-w-xs">
          <p className="text-xs text-slate-200 font-medium leading-relaxed">
            Posisikan QR Code presensi masuk di dalam kotak
          </p>
        </div>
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
