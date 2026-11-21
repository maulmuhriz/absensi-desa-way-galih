import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Camera,
  RotateCcw,
  ShieldCheck,
  Send,
  X,
  MapPin,
  RefreshCw,
  FileSpreadsheet,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useAttendance } from '../context/AttendanceContext';
import { useGeolocation } from '../hooks/useGeolocation';
import { getFreshDeviceCoordinates } from '../utils/geo';
import { useLiveClock } from '../hooks/useLiveClock';
import { useToast } from '../context/ToastContext';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import api from '../services/api';

export default function TugasLuarPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { recordAttendance, todayStatus, todayLoaded, refreshTodayAttendance } = useAttendance();
  const { coords, fetchLocation } = useGeolocation(true);
  const { timeString, dateString } = useLiveClock();
  const { showToast } = useToast();

  const [fotoDepan, setFotoDepan] = useState(null);
  const [fotoBelakang, setFotoBelakang] = useState(null);
  const [keterangan, setKeterangan] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [districtName, setDistrictName] = useState('LOKASI PENUGASAN TUGAS LUAR');

  // Deteksi nama wilayah / kecamatan secara dinamis sesuai titik GPS terkini
  useEffect(() => {
    if (!coords?.latitude || !coords?.longitude) return;
    const fetchArea = async () => {
      try {
        const res = await fetch(
          `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${coords.latitude}&longitude=${coords.longitude}&localityLanguage=id`
        );
        const data = await res.json();
        const area = data.locality || data.city || data.principalSubdivision;
        if (area) {
          setDistrictName(`LOKASI PENUGASAN - ${area.toUpperCase()}`);
        }
      } catch {
        setDistrictName('LOKASI PENUGASAN TUGAS LUAR');
      }
    };
    fetchArea();
  }, [coords?.latitude, coords?.longitude]);

  // Active camera modal state: 'depan' | 'belakang' | null
  const [activeCamera, setActiveCamera] = useState(null);
  const [cameraStream, setCameraStream] = useState(null);
  const videoRef = useRef(null);
  const fileInputDepanRef = useRef(null);
  const fileInputBelakangRef = useRef(null);

  // Guard: Jika user sudah presensi SAH hari ini (QR, Tugas Luar, atau Manual),
  // kunci akses. Menunggu todayLoaded agar tidak memblokir berdasarkan cache.
  // Presensi Tugas Luar yang DITOLAK admin tidak lagi memblokir (status kembali
  // NOT_CHECKED_IN dari server), sehingga pegawai dapat mengirim ulang.
  useEffect(() => {
    if (!todayLoaded) return;

    if (todayStatus.status !== 'NOT_CHECKED_IN') {
      showToast(
        `Anda sudah melakukan presensi hari ini (${todayStatus.method || 'QR/Tugas Luar'} pukul ${todayStatus.checkInTime || ''}). Presensi hanya dapat dilakukan 1 kali sehari.`,
        'info'
      );
      navigate('/', { replace: true });
    }
  }, [todayLoaded, todayStatus, navigate, showToast]);

  // Handle image uploaded via file picker fallback
  const handleFileChange = (e, type) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width || 800;
        canvas.height = img.height || 600;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        // Apply dark bottom gradient for watermark readability
        const grad = ctx.createLinearGradient(0, canvas.height - 120, 0, canvas.height);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(1, 'rgba(0,0,0,0.85)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, canvas.height - 120, canvas.width, 120);

        // Stamp Watermark text
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 20px sans-serif';
        const tag = type === 'depan' ? 'WAY GALIH - PRESENSI TUGAS LUAR' : districtName;
        ctx.fillText(tag, 20, canvas.height - 50);

        ctx.font = '14px monospace';
        const lat = coords?.latitude ? coords.latitude.toFixed(6) : '-';
        const lon = coords?.longitude ? coords.longitude.toFixed(6) : '-';
        const akurasiM = coords?.accuracy ? `(±${coords.accuracy.toFixed(1)}m)` : '';
        const info = `${dateString} ${timeString} • ${lat}, ${lon} ${akurasiM}`;
        ctx.fillText(info, 20, canvas.height - 20);

        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        if (type === 'depan') {
          setFotoDepan(dataUrl);
        } else {
          setFotoBelakang(dataUrl);
        }
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };

  // Start live camera stream
  const openCamera = async (type) => {
    setActiveCamera(type);
    fetchLocation(); // Selalu picu pembaruan koordinat GPS perangkat terkini saat membuka kamera
    try {
      const facing = type === 'depan' ? 'user' : 'environment';
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      setCameraStream(stream);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch {
      // Fallback: If camera access is denied or not supported, provide file / native camera picker
      showToast('Kamera browser tidak terbuka. Silakan pilih foto / gunakan kamera perangkat.', 'info');
      setActiveCamera(null);
      if (type === 'depan' && fileInputDepanRef.current) {
        fileInputDepanRef.current.click();
      } else if (type === 'belakang' && fileInputBelakangRef.current) {
        fileInputBelakangRef.current.click();
      }
    }
  };

  // Close live camera stream
  const closeCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach((track) => track.stop());
      setCameraStream(null);
    }
    setActiveCamera(null);
  };

  // Capture photo from live video and burn watermark
  const capturePhoto = async () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth || 640;
    canvas.height = videoRef.current.videoHeight || 480;
    const ctx = canvas.getContext('2d');

    // Draw video frame
    ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);

    // Apply dark bottom gradient for watermark readability
    const grad = ctx.createLinearGradient(0, canvas.height - 100, 0, canvas.height);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.85)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, canvas.height - 100, canvas.width, 100);

    // Stamp Watermark text dengan koordinat satelit terkini
    let currentCoords = coords;
    try {
      const fresh = await getFreshDeviceCoordinates(3000);
      if (fresh?.latitude) currentCoords = fresh;
    } catch {
      // fallback
    }

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px sans-serif';
    const tag = activeCamera === 'depan' ? 'WAY GALIH - PRESENSI TUGAS LUAR' : districtName;
    ctx.fillText(tag, 16, canvas.height - 40);

    ctx.font = '12px monospace';
    const lat = currentCoords?.latitude ? currentCoords.latitude.toFixed(6) : '-';
    const lon = currentCoords?.longitude ? currentCoords.longitude.toFixed(6) : '-';
    const akurasiM = currentCoords?.accuracy ? `(±${currentCoords.accuracy.toFixed(1)}m)` : '';
    const info = `${dateString} ${timeString} • ${lat}, ${lon} ${akurasiM}`;
    ctx.fillText(info, 16, canvas.height - 18);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);

    if (activeCamera === 'depan') {
      setFotoDepan(dataUrl);
    } else {
      setFotoBelakang(dataUrl);
    }

    closeCamera();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!fotoDepan) {
      showToast('Wajib melampirkan Foto Tampak Depan (Wajah)', 'error');
      return;
    }
    if (!fotoBelakang) {
      showToast('Wajib melampirkan Foto Tampak Belakang/Aktivitas', 'error');
      return;
    }
    if (!keterangan.trim() || keterangan.trim().length < 5) {
      showToast('Keterangan tugas luar minimal 5 karakter', 'error');
      return;
    }

    setSubmitting(true);

    try {
      // Selalu paksa pembacaan GPS hardware perangkat terkini seketika (anti stale & anti cache)
      let activeCoords = coords;
      try {
        const fresh = await getFreshDeviceCoordinates(4000);
        if (fresh?.latitude) activeCoords = fresh;
      } catch {
        // fallback
      }

      // Helper dataURL to blob (menerima string dataURL langsung dari kamera atau object url)
      const toBlob = (photo) => {
        const dataUrl = typeof photo === 'string' ? photo : photo?.url;
        if (!dataUrl || !dataUrl.startsWith('data:')) return null;
        const [header, base64] = dataUrl.split(',');
        const mime = header.match(/:(.*?);/)?.[1] || 'image/jpeg';
        const binary = atob(base64);
        const array = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) array[i] = binary.charCodeAt(i);
        return new Blob([array], { type: mime });
      };

      const formData = new FormData();
      formData.append('deskripsi', keterangan);
      if (activeCoords?.latitude) formData.append('latitude', activeCoords.latitude);
      if (activeCoords?.longitude) formData.append('longitude', activeCoords.longitude);
      if (activeCoords?.accuracy) formData.append('akurasi_meter', activeCoords.accuracy);

      const blobDepan = toBlob(fotoDepan);
      if (blobDepan) {
        formData.append('foto_depan', blobDepan, 'foto_depan.jpg');
      }
      const blobBelakang = toBlob(fotoBelakang);
      if (blobBelakang) {
        formData.append('foto_belakang', blobBelakang, 'foto_belakang.jpg');
      }

      const res = await api.post('/attendance/tugas-luar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const waktu = res.data?.data?.waktu ? res.data.data.waktu.slice(0, 5) + ' WIB' : timeString;

      recordAttendance({
        status: 'DUTY_OUTSIDE',
        checkInTime: waktu,
        method: 'Tugas Luar Kantor',
        notes: keterangan.slice(0, 45) + (keterangan.length > 45 ? '...' : ''),
        dutyDetails: {
          keterangan,
          latitude: activeCoords?.latitude || null,
          longitude: activeCoords?.longitude || null,
          submittedAt: new Date().toISOString(),
        },
      });

      if (refreshTodayAttendance) refreshTodayAttendance();

      setSubmitting(false);
      showToast(res.data?.message || 'Presensi Tugas Luar berhasil disimpan! Status: Hadir', 'success');
      navigate('/');
    } catch (err) {
      setSubmitting(false);
      const errMsg =
        err.response?.data?.message ||
        (err.response?.status === 409
          ? 'Anda sudah melakukan presensi Tugas Luar hari ini.'
          : err.response?.status === 422
          ? 'Presensi Tugas Luar ditolak. Pastikan Anda berada di luar radius kantor dan lampirkan foto bukti kegiatan.'
          : 'Gagal mengirim presensi tugas luar ke server.');
      showToast(errMsg, 'error');
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-5 max-w-4xl mx-auto animate-in fade-in duration-200">
      {/* Top Header */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="p-2 rounded-full hover:bg-slate-100 active:scale-95 text-slate-700 transition-colors"
        >
          <ArrowLeft className="w-5 h-5 stroke-[2.2]" />
        </button>
        <div className="flex items-center gap-2">
          <FileSpreadsheet className="w-5 h-5 text-[#006338]" />
          <h2 className="text-base font-bold text-slate-900 tracking-tight">
            Form Tugas Luar Kantor
          </h2>
        </div>
      </div>

      {/* User Information Card (Clean Editorial Card) */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs">
        <span className="text-[10px] font-bold uppercase tracking-wider text-[#006338] block">
          ABSENSI TUGAS LUAR KANTOR
        </span>
        <h3 className="text-base font-bold text-slate-900 mt-0.5">
          {user?.name || 'Aparatur Desa'}
        </h3>
        <p className="text-xs text-slate-600 font-medium">
          {(typeof user?.roles?.[0] === 'string' ? user.roles[0] : user?.roles?.[0]?.nama || user?.roles?.[0]?.name) || 'Aparatur Desa'} • {user?.jabatan || 'Pemerintah Desa Way Galih'}
        </p>
        <p className="text-[11px] font-semibold text-slate-700 mt-1.5 flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
          <span>{dateString} • {timeString}</span>
        </p>

        {/* Real-time GPS location chip (Clean Slate Chip) */}
        <div
          onClick={fetchLocation}
          className="mt-2.5 flex items-center justify-between gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 cursor-pointer transition-all"
          title="Klik untuk menyegarkan koordinat GPS perangkat terkini"
        >
          <div className="flex items-center gap-1.5 truncate">
            <MapPin className="w-3.5 h-3.5 shrink-0 text-[#006338]" />
            <span className="truncate">
              {coords?.latitude
                ? `GPS Aktif: ${coords.latitude.toFixed(6)}, ${coords.longitude.toFixed(6)} (±${coords.accuracy ? coords.accuracy.toFixed(1) + 'm' : '10m'})`
                : 'Mendeteksi titik koordinat GPS... (Klik untuk segarkan)'}
            </span>
          </div>
          <RotateCcw className="w-3 h-3 text-slate-500 shrink-0 ml-1" />
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* FOTO DOKUMENTASI GRID (Desktop: 2 cols, Mobile: 1 col) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* FIELD 1: FOTO TAMPAK DEPAN (WAJAH) */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-800 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Camera className="w-4 h-4 text-[#006338]" />
                1. Foto Tampak Depan (Wajah)*
              </span>
              <span className="text-[10px] text-slate-400 font-normal">Pastikan wajah tampak jelas</span>
            </label>

            {fotoDepan ? (
              <div className="relative rounded-2xl overflow-hidden border border-slate-200 shadow-xs group">
                <img
                  src={typeof fotoDepan === 'string' ? fotoDepan : fotoDepan.url}
                  alt="Foto Tampak Depan"
                  className="w-full h-48 object-cover"
                />
                {/* Geotag Watermark Overlay */}
                <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/90 via-black/60 to-transparent text-white">
                  <p className="text-xs font-bold tracking-tight text-emerald-300">
                    {typeof fotoDepan === 'string' ? 'WAY GALIH - PRESENSI TUGAS LUAR' : fotoDepan.title}
                  </p>
                  <p className="text-[10px] font-mono opacity-90">
                    {typeof fotoDepan === 'string'
                      ? `${dateString} • ${coords?.latitude ? `${coords.latitude.toFixed(6)}, ${coords.longitude.toFixed(6)} (±${coords?.accuracy ? coords.accuracy.toFixed(1) + 'm' : '10m'})` : 'Mendeteksi GPS...'}`
                      : fotoDepan.meta}
                  </p>
                </div>

                {/* Retake Button */}
                <button
                  type="button"
                  onClick={() => openCamera('depan')}
                  className="absolute top-2.5 right-2.5 p-2 rounded-full bg-black/60 hover:bg-black/80 text-white backdrop-blur-md transition-colors"
                  title="Ambil Ulang Foto"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div
                onClick={() => openCamera('depan')}
                className="border-2 border-dashed border-emerald-300/80 bg-emerald-50/30 hover:bg-emerald-50/60 rounded-2xl p-6 text-center transition-colors cursor-pointer"
              >
                <div className="w-12 h-12 rounded-full bg-emerald-100 text-[#006338] flex items-center justify-center mx-auto mb-2 shadow-2xs">
                  <Camera className="w-6 h-6 stroke-[2]" />
                </div>
                <p className="text-xs font-bold text-slate-800">Buka Kamera Depan</p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Pastikan wajah tampak jelas di depan kamera
                </p>
              </div>
            )}
          </div>

          {/* FIELD 2: FOTO TAMPAK BELAKANG / AKTIVITAS */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-800 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Camera className="w-4 h-4 text-[#006338]" />
                2. Foto Tampak Belakang*
              </span>
              <span className="text-[10px] text-slate-400 font-normal">Foto dari belakang / aktivitas</span>
            </label>

            {fotoBelakang ? (
              <div className="relative rounded-2xl overflow-hidden border border-slate-200 shadow-xs group">
                <img
                  src={typeof fotoBelakang === 'string' ? fotoBelakang : fotoBelakang.url}
                  alt="Foto Tampak Belakang"
                  className="w-full h-48 object-cover"
                />
                {/* Geotag Watermark Overlay */}
                <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/90 via-black/60 to-transparent text-white">
                  <p className="text-xs font-bold tracking-tight text-emerald-300">
                    {typeof fotoBelakang === 'string' ? districtName : fotoBelakang.title}
                  </p>
                  <p className="text-[10px] font-mono opacity-90">
                    {typeof fotoBelakang === 'string'
                      ? `${dateString} • ${coords?.latitude ? `${coords.latitude.toFixed(6)}, ${coords.longitude.toFixed(6)} (±${coords?.accuracy ? coords.accuracy.toFixed(1) + 'm' : '10m'})` : 'Mendeteksi GPS...'}`
                      : fotoBelakang.meta}
                  </p>
                </div>

                {/* Retake Button */}
                <button
                  type="button"
                  onClick={() => openCamera('belakang')}
                  className="absolute top-2.5 right-2.5 p-2 rounded-full bg-black/60 hover:bg-black/80 text-white backdrop-blur-md transition-colors"
                  title="Ambil Ulang Foto"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div
                onClick={() => openCamera('belakang')}
                className="border-2 border-dashed border-emerald-300/80 bg-emerald-50/30 hover:bg-emerald-50/60 rounded-2xl p-6 text-center transition-colors cursor-pointer"
              >
                <div className="w-12 h-12 rounded-full bg-emerald-100 text-[#006338] flex items-center justify-center mx-auto mb-2 shadow-2xs">
                  <Camera className="w-6 h-6 stroke-[2]" />
                </div>
                <p className="text-xs font-bold text-slate-800">Buka Kamera Belakang</p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Foto situasi penugasan dari belakang terlihat jelas di kamera
                </p>
              </div>
            )}
          </div>
        </div>

        {/* FIELD 3: RINCIAN & KETERANGAN */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-slate-800">
              3. Rincian & Keterangan Tugas Luar*
            </label>
            <span className="text-[10px] font-medium text-slate-400">
              {keterangan.length}/500 Karakter
            </span>
          </div>
          <textarea
            rows={3}
            value={keterangan}
            onChange={(e) => setKeterangan(e.target.value)}
            maxLength={500}
            placeholder="Tuliskan alasan penugasan / kegiatan dinas secara jelas..."
            className="w-full text-xs p-3.5 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#006338]/30 transition-all bg-white"
          />
        </div>

        {/* SECURITY & GPS LOG ENCRYPTION NOTICE */}
        <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-[#006338] shrink-0 mt-0.5" />
          <p className="text-[11px] text-slate-700 leading-relaxed font-medium">
            Data presensi penugasan luar ini akan langsung tercatat pada Sistem Informasi Manajemen Aparatur Desa Way Galih beserta log GPS dan foto geotagging terenkripsi.
          </p>
        </div>

        {/* Hidden native camera / file pickers */}
        <input
          type="file"
          ref={fileInputDepanRef}
          accept="image/*"
          capture="user"
          className="hidden"
          onChange={(e) => handleFileChange(e, 'depan')}
        />
        <input
          type="file"
          ref={fileInputBelakangRef}
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => handleFileChange(e, 'belakang')}
        />

        {/* SUBMIT ACTIONS */}
        <div className="space-y-2 pt-2">
          <Button
            type="submit"
            variant="primary"
            fullWidth
            loading={submitting}
            icon={Send}
            className="py-3.5 shadow-md shadow-[#006338]/20"
          >
            Kirim Presensi Tugas Luar
          </Button>

          <button
            type="button"
            onClick={() => navigate('/')}
            className="w-full py-2.5 text-xs font-bold text-slate-500 hover:text-slate-800 transition-colors flex items-center justify-center gap-1.5"
          >
            <X className="w-3.5 h-3.5" />
            <span>Batal / Kembali ke Beranda</span>
          </button>
        </div>
      </form>

      {/* CAMERA VIEWFINDER MODAL */}
      <Modal
        isOpen={!!activeCamera}
        onClose={closeCamera}
        title={activeCamera === 'depan' ? 'Kamera Depan (Wajah)' : 'Kamera Belakang (Aktivitas)'}
        subtitle="Posisikan subjek sesuai instruksi"
      >
        <div className="space-y-4">
          <div className="relative rounded-2xl overflow-hidden bg-black aspect-video flex items-center justify-center">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
            />
          </div>

          <div>
            <Button variant="primary" fullWidth icon={Camera} onClick={capturePhoto}>
              Ambil Foto
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
