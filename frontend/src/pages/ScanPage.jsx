import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Html5Qrcode } from 'html5-qrcode';
import { ArrowLeft, MapPin, Zap, CheckCircle2, AlertTriangle, QrCode, RotateCw } from 'lucide-react';
import { useGeolocation } from '../hooks/useGeolocation';
import { getFreshDeviceCoordinates, getAccuratePositionMultiSample } from '../utils/geo';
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

  // Guard: Jika pegawai sudah melakukan presensi hari ini, kunci akses dan kembalikan ke beranda
  useEffect(() => {
    if (todayStatus.status !== 'NOT_CHECKED_IN') {
      showToast(
        `Anda sudah melakukan presensi hari ini (${todayStatus.method || 'QR/Tugas Luar'} pukul ${todayStatus.checkInTime || ''}). Presensi hanya dapat dilakukan 1 kali sehari.`,
        'info'
      );
      navigate('/', { replace: true });
    }
  }, [todayStatus, navigate, showToast]);

  // Handle successful attendance entry murni via server backend
  const handleAttendanceSuccess = async (qrContent = 'WAY-GALIH-PRESENSI-2026') => {
    if (scanSuccess) return;

    // Selalu utamakan koordinat live yang sedang aktif ditampilkan di layar bawah (coordsRef.current)
    // Hindari memanggil getCurrentPosition baru saat scanning karena di mobile dapat mengembalikan cache BTS lama!
    let activeCoords = coordsRef.current;

    // Jika belum ada koordinat live yang terkunci, baru lakukan pengambilan instan
    if (!activeCoords?.latitude || !activeCoords?.longitude) {
      try {
        activeCoords = await getFreshDeviceCoordinates(5000);
      } catch (err) {
        console.warn('Gagal membaca GPS cadangan:', err);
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

  // Kalibrasi presisi untuk Admin: menggunakan multi-sample GPS stabilization
  const handleCalibrateOffice = async () => {
    setCalibrating(true);
    try {
      showToast('Sedang menstabilkan sinyal satelit GPS...', 'info');
      const accuratePos = await getAccuratePositionMultiSample(3);

      await api.patch('/admin/office-settings', {
        latitude: accuratePos.latitude,
        longitude: accuratePos.longitude,
        radius_meter: office?.radiusMeters || 50,
      });
      showToast(`Titik kantor berhasil dikalibrasi ke lokasi saat ini! (Akurasi ±${accuratePos.accuracy || 5}m)`, 'success');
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
            html5QrCode
              .stop()
              .then(() => {
                if (handleScanRef.current) handleScanRef.current(decodedText);
              })
              .catch(() => {
                if (handleScanRef.current) handleScanRef.current(decodedText);
              });
          },
          () => {}
        );
      } catch {
        setCameraError('Tidak dapat mengakses kamera belakang. Izinkan akses kamera pada browser Anda.');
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
        } catch {}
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

  const officeName = office?.name || 'Balai Desa Way Galih';
  const officeRadius = office?.radiusMeters || 50;
  const isLocValid = isValidLocation;
  const distLabel = distance !== null ? `${Math.round(distance)}m` : geoLoading ? 'Mencari...' : '-';
  const accLabel = coords?.accuracy ? `±${Math.round(coords.accuracy)}m` : null;

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col justify-between p-4 relative overflow-hidden select-none">
      {/* Top Floating Success / Status Banner */}
      {scanSuccess ? (
        <div className="absolute top-5 left-4 right-4 max-w-md mx-auto z-50 flex items-center justify-center gap-2 py-3 px-5 bg-emerald-900/95 border border-emerald-500 text-white rounded-2xl shadow-2xl backdrop-blur-md animate-in slide-in-from-top duration-300">
          <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0" />
          <span className="text-sm font-bold tracking-tight">Presensi Masuk Berhasil!</span>
        </div>
      ) : todayStatus.status !== 'NOT_CHECKED_IN' ? (
        <div className="absolute top-5 left-4 right-4 max-w-md mx-auto z-50 flex items-center justify-between gap-2 py-2.5 px-4 bg-slate-900/90 text-white rounded-2xl shadow-xl backdrop-blur-md animate-in slide-in-from-top duration-300">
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

      {/* TOP CONTROLS & GPS CHIP */}
      <div className="flex items-center justify-between z-20 pt-2 w-full max-w-2xl mx-auto">
        {/* Back button */}
        <button
          type="button"
          onClick={() => navigate('/')}
          className="p-3 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 backdrop-blur-md text-white transition-all cursor-pointer"
          title="Kembali ke Beranda"
        >
          <ArrowLeft className="w-5 h-5 stroke-[2.2]" />
        </button>

        {/* GPS Location Validation Chip (Desain Clean Slate, Tanpa Border Warna-Warni) */}
        <button
          type="button"
          onClick={() => fetchLocation()}
          disabled={geoLoading}
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold backdrop-blur-md bg-slate-900/80 hover:bg-slate-900 text-slate-200 transition-all cursor-pointer active:scale-95"
          title="Klik untuk memperbarui koordinat GPS terkini"
        >
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              geoLoading
                ? 'bg-amber-400 animate-ping'
                : isLocValid
                ? 'bg-emerald-400'
                : 'bg-rose-400'
            }`}
          />
          <span className="truncate max-w-[220px] sm:max-w-none">
            {geoLoading
              ? 'Mencari GPS...'
              : geoError
              ? 'GPS Belum Aktif'
              : `${officeName} • ${distLabel} ${isLocValid ? '(Dalam Radius)' : `(Batas ${officeRadius}m)`}${accLabel ? ` • GPS ${accLabel}` : ''}`}
          </span>
          <RotateCw className={`w-3 h-3 text-slate-400 shrink-0 ${geoLoading ? 'animate-spin' : ''}`} />
        </button>

        {/* Torch / Flash button */}
        <button
          type="button"
          onClick={toggleTorch}
          className={`p-3 rounded-full backdrop-blur-md transition-all active:scale-95 cursor-pointer ${
            torchOn
              ? 'bg-amber-400 text-slate-900 shadow-md shadow-amber-400/30'
              : 'bg-white/10 hover:bg-white/20 text-white'
          }`}
          title="Nyalakan Lampu Senter"
        >
          <Zap className="w-5 h-5 stroke-[2.2]" />
        </button>
      </div>

      {/* CAMERA VIEWFINDER & OVERLAY */}
      <div className="relative my-auto flex flex-col items-center justify-center w-full max-w-sm mx-auto">
        <div className="relative w-[280px] h-[280px] flex items-center justify-center">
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

          {/* Viewfinder Corners */}
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            <div className="absolute top-0 left-0 w-11 h-11 border-t-[4px] border-l-[4px] border-emerald-400 rounded-tl-2xl"></div>
            <div className="absolute top-0 right-0 w-11 h-11 border-t-[4px] border-r-[4px] border-emerald-400 rounded-tr-2xl"></div>
            <div className="absolute bottom-0 left-0 w-11 h-11 border-b-[4px] border-l-[4px] border-emerald-400 rounded-bl-2xl"></div>
            <div className="absolute bottom-0 right-0 w-11 h-11 border-b-[4px] border-r-[4px] border-emerald-400 rounded-br-2xl"></div>
            <div className="w-[88%] h-0.5 bg-gradient-to-r from-transparent via-emerald-400 to-transparent shadow-[0_0_12px_#34d399] animate-scan-laser"></div>
          </div>
        </div>

        {/* Viewfinder Guidance Label */}
        <div className="mt-5 px-4 py-2.5 rounded-2xl bg-slate-900/80 backdrop-blur-md text-center max-w-xs space-y-1">
          <p className="text-xs text-slate-200 font-medium">
            Posisikan QR Code presensi masuk di dalam kotak
          </p>
          <div className="flex items-center justify-center gap-1.5 text-[10px] text-slate-400 font-mono">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>
              {coords?.latitude
                ? `GPS: ${coords.latitude.toFixed(6)}, ${coords.longitude.toFixed(6)}${accLabel ? ` (${accLabel})` : ''}`
                : 'Mendeteksi sinyal GPS...'}
            </span>
          </div>
        </div>

        {/* Quick Calibration Action for Admin, Testing, or when out of radius */}
        {coords && (!isLocValid || hasRole('Admin') || (typeof window !== 'undefined' && window.location.hostname === 'localhost')) && (
          <div className="mt-3 px-3.5 py-2.5 rounded-xl bg-slate-900/90 text-center max-w-xs flex items-center justify-between gap-2 shadow-lg border border-slate-800">
            <div className="text-left">
              <span className="text-slate-300 text-[11px] block font-medium">
                {isLocValid ? `Radius ${officeRadius}m aktif` : `Jarak ${distLabel} dari kantor`}
              </span>
              <span className="text-[10px] text-slate-400 font-mono block">
                Target: {office?.latitude ? Number(office.latitude).toFixed(4) : '-'}, {office?.longitude ? Number(office.longitude).toFixed(4) : '-'}
              </span>
            </div>
            <button
              type="button"
              onClick={handleCalibrateOffice}
              disabled={calibrating}
              className="px-2.5 py-1.5 bg-[#006338] hover:bg-[#004d2b] active:scale-95 text-white font-semibold rounded-lg text-[10px] shrink-0 cursor-pointer disabled:opacity-50 transition-all shadow-xs"
              title="Perbarui titik koordinat Balai Desa di database ke lokasi Anda saat ini"
            >
              {calibrating ? 'Menyimpan...' : 'Sinkronkan Titik'}
            </button>
          </div>
        )}
      </div>

      {/* BOTTOM STATUS */}
      <div className="space-y-4 pb-6 z-20 text-center">
        <div className="flex items-center justify-center gap-2 text-xs font-medium text-slate-300">
          <QrCode className="w-4 h-4 text-emerald-400" />
          <span>Mencari QR Code Presensi...</span>
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
        </div>
      </div>
    </div>
  );
}
