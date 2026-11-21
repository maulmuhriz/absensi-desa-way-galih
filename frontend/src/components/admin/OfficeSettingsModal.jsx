import { useState, useEffect } from 'react';
import { Sliders, MapPin, Check, Info, Compass, QrCode } from 'lucide-react';
import adminService from '../../services/adminService';
import { getAccuratePositionMultiSample } from '../../utils/geo';

export default function OfficeSettingsModal({ isOpen, onClose, currentSettings, onSaved }) {
  // Jangan pernah menebak koordinat kantor. Sebelum data server termuat,
  // field dibiarkan kosong dan tombol simpan dinonaktifkan, agar admin tidak
  // tanpa sengaja memindahkan titik kantor ke koordinat default hardcoded.
  const [latitude, setLatitude] = useState(currentSettings?.latitude ? String(currentSettings.latitude) : '');
  const [longitude, setLongitude] = useState(currentSettings?.longitude ? String(currentSettings.longitude) : '');
  const [qrCodeValue, setQrCodeValue] = useState(currentSettings?.qr_code_value || '');
  const [radius, setRadius] = useState(currentSettings?.radius_meter || 150);
  const [gpsTolerance, setGpsTolerance] = useState(currentSettings?.toleransi_terlambat_menit || 15);
  const [jamMasuk, setJamMasuk] = useState(currentSettings?.jam_masuk?.substring(0, 5) || '08:00');
  const [jamPulang, setJamPulang] = useState(currentSettings?.jam_pulang?.substring(0, 5) || '16:00');
  const [gettingLocation, setGettingLocation] = useState(false);
  const [locationStatus, setLocationStatus] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  // Koordinat wajib ada (dari server atau dari pembacaan GPS) sebelum menyimpan.
  const koordinatSiap =
    latitude !== '' && longitude !== '' && !Number.isNaN(parseFloat(latitude)) && !Number.isNaN(parseFloat(longitude));

  useEffect(() => {
    if (currentSettings) {
      if (currentSettings.latitude) setLatitude(String(currentSettings.latitude));
      if (currentSettings.longitude) setLongitude(String(currentSettings.longitude));
      if (currentSettings.qr_code_value) setQrCodeValue(currentSettings.qr_code_value);
      if (currentSettings.radius_meter) setRadius(currentSettings.radius_meter);
      if (currentSettings.toleransi_terlambat_menit) setGpsTolerance(currentSettings.toleransi_terlambat_menit);
      if (currentSettings.jam_masuk) setJamMasuk(currentSettings.jam_masuk.substring(0, 5));
      if (currentSettings.jam_pulang) setJamPulang(currentSettings.jam_pulang.substring(0, 5));
    }
  }, [currentSettings]);

  if (!isOpen) return null;

  const handleGetCurrentLocation = async () => {
    setGettingLocation(true);
    setError(null);
    setLocationStatus('Membaca satelit GPS perangkat...');

    try {
      const accuratePos = await getAccuratePositionMultiSample(3, (cur, tot) => {
        setLocationStatus(`Stabilisasi satelit GPS (${cur}/${tot})...`);
      });

      setLatitude(accuratePos.latitude.toFixed(8));
      setLongitude(accuratePos.longitude.toFixed(8));
      setLocationStatus(`Terkunci presisi (Akurasi ±${accuratePos.accuracy || 5}m)`);
    } catch (err) {
      setError('Gagal membaca koordinat GPS: ' + (err.message || 'Izin lokasi ditolak'));
      setLocationStatus(null);
    } finally {
      setGettingLocation(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();

    if (!koordinatSiap) {
      setError('Koordinat kantor belum tersedia. Muat ulang data kantor atau gunakan tombol "Gunakan Lokasi Saat Ini" terlebih dahulu.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const res = await adminService.updateOfficeSettings({
        latitude: parseFloat(latitude),
        longitude: parseFloat(longitude),
        qr_code_value: qrCodeValue.trim(),
        radius_meter: parseInt(radius, 10),
        jam_masuk: jamMasuk + ':00',
        jam_pulang: jamPulang + ':00',
        toleransi_terlambat_menit: parseInt(gpsTolerance, 10),
      });
      if (onSaved) onSaved(res.data);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal menyimpan pengaturan kantor.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-100 overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-slate-100 flex items-start justify-between">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-slate-100 text-slate-800">
              <Sliders className="w-5 h-5 text-[#006338]" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Pengaturan Batas Radius, Koordinat & Jam Kerja
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Konfigurasi titik koordinat Balai Desa Way Galih, radius geofencing, kode QR presensi, dan jam masuk aparatur.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 text-xl font-medium leading-none cursor-pointer p-1"
          >
            &times;
          </button>
        </div>

        {/* Body Form */}
        <form onSubmit={handleSave} className="p-6 space-y-5 overflow-y-auto">
          {error && (
            <div className="p-3 bg-rose-50 text-rose-800 text-xs rounded-xl">
              {error}
            </div>
          )}

          {/* Section 1: Lokasi Kantor & Geofencing */}
          <div>
            <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
              <h3 className="text-xs font-bold text-slate-800 flex items-center gap-2">
                <span className="w-4 h-4 rounded-full bg-slate-100 text-slate-700 text-[10px] flex items-center justify-center font-bold">
                  1
                </span>
                Pengaturan Titik Lokasi Kantor
              </h3>

              <div className="flex items-center gap-2">
                {locationStatus && (
                  <span className="text-[11px] font-semibold text-emerald-800 animate-in fade-in">
                    {locationStatus}
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleGetCurrentLocation}
                  disabled={gettingLocation}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-bold cursor-pointer transition-colors disabled:opacity-50"
                  title="Ambil titik koordinat fisik di mana perangkat saat ini berada"
                >
                  <Compass className={`w-3.5 h-3.5 text-[#006338] ${gettingLocation ? 'animate-spin' : ''}`} />
                  <span>{gettingLocation ? 'Mengunci GPS...' : 'Ambil Koordinat Saat Ini'}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Latitude */}
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 block">
                  Latitude Kantor Balai Desa *
                </label>
                <input
                  type="text"
                  required
                  value={latitude}
                  onChange={(e) => setLatitude(e.target.value)}
                  placeholder="-5.37210200"
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-mono text-slate-800 focus:outline-[#006338] font-semibold"
                />
                <p className="text-[10px] text-slate-400">Garis lintang (contoh: -5.37210200)</p>
              </div>

              {/* Longitude */}
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 block">
                  Longitude Kantor Balai Desa *
                </label>
                <input
                  type="text"
                  required
                  value={longitude}
                  onChange={(e) => setLongitude(e.target.value)}
                  placeholder="105.32891100"
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-mono text-slate-800 focus:outline-[#006338] font-semibold"
                />
                <p className="text-[10px] text-slate-400">Garis bujur (contoh: 105.32891100)</p>
              </div>

              {/* Radius */}
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 block">
                  Radius Batas Presensi Balai Desa
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="10"
                    max="50000"
                    value={radius}
                    onChange={(e) => setRadius(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-[#006338] pr-24"
                  />
                  <span className="absolute right-2 top-2 px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700">
                    Radius Aktif
                  </span>
                </div>
                <p className="text-[10px] text-slate-400">Aparatur wajib berada dalam radius {radius}m saat presensi</p>
              </div>

              {/* QR Code Payload Value */}
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 block">
                  Kode Nilai QR Presensi Kantor *
                </label>
                <div className="relative flex items-center">
                  <input
                    type="text"
                    required
                    value={qrCodeValue}
                    onChange={(e) => setQrCodeValue(e.target.value)}
                    placeholder="Masukkan nilai QR Code kantor"
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-800 focus:outline-[#006338]"
                  />
                  <QrCode className="w-4 h-4 text-slate-400 absolute right-3 pointer-events-none" />
                </div>
                <p className="text-[10px] text-slate-400">Token unik yang dicocokkan saat pegawai scan QR</p>
              </div>
            </div>

            {/* Perimeter Preview Card */}
            <div className="mt-3 p-3.5 bg-slate-50 rounded-xl flex items-start gap-3">
              <div className="p-2 rounded-lg bg-[#006338] text-white shrink-0">
                <MapPin className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900">
                  Perimeter Batas {radius} Meter Aktif
                </h4>
                <p className="text-[11px] text-slate-600 leading-relaxed mt-0.5">
                  Titik acuan: <strong className="font-mono text-slate-800">{latitude}, {longitude}</strong>. Menjangkau seluruh area Kantor Balai Desa Way Galih.
                </p>
              </div>
            </div>
          </div>

          {/* Section 2: Jam Kerja & Presensi Masuk */}
          <div className="pt-4 border-t border-slate-100">
            <h3 className="text-xs font-bold text-slate-800 flex items-center gap-2 mb-3">
              <span className="w-4 h-4 rounded-full bg-slate-100 text-slate-700 text-[10px] flex items-center justify-center font-bold">
                2
              </span>
              Pengaturan Jam Kerja Kantor & Sesi Presensi
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 block">
                  Jam Masuk Kantor *
                </label>
                <input
                  type="time"
                  required
                  value={jamMasuk}
                  onChange={(e) => setJamMasuk(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-[#006338]"
                />
                <p className="text-[10px] text-slate-400">Target jam masuk kerja aparatur</p>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 block">
                  Toleransi Terlambat
                </label>
                <div className="relative flex items-center">
                  <input
                    type="number"
                    min="0"
                    max="120"
                    value={gpsTolerance}
                    onChange={(e) => setGpsTolerance(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-[#006338] pr-14"
                  />
                  <span className="absolute right-3 text-[11px] font-bold text-slate-500">Menit</span>
                </div>
                <p className="text-[10px] text-slate-400">Batas tepat waktu ({gpsTolerance} menit toleransi)</p>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 block">
                  Jam Pulang Kantor *
                </label>
                <input
                  type="time"
                  required
                  value={jamPulang}
                  onChange={(e) => setJamPulang(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-[#006338]"
                />
                <p className="text-[10px] text-slate-400">Akhir jam kerja kantor hari berjalan</p>
              </div>
            </div>

            <div className="mt-3 p-3 bg-slate-50 rounded-xl text-[11px] text-slate-600 leading-relaxed space-y-1">
              <p className="font-bold text-slate-800 flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-[#006338]" />
                Ketentuan Validasi Jam Presensi Kantor Desa Way Galih:
              </p>
              <ul className="list-disc list-inside space-y-0.5 text-[10.5px] text-slate-600 pl-1">
                <li><strong>Sesi Presensi Masuk Pagi:</strong> Dibuka 90 menit sebelum jam masuk kerja (mulai 06:30 WIB).</li>
                <li><strong>Hadir Tepat Waktu:</strong> Scan dilakukan antara jam 06:30 s/d jam masuk + toleransi keterlambatan ({gpsTolerance} menit).</li>
                <li><strong>Terlambat:</strong> Scan dilakukan melewati batas toleransi masuk hingga jam pulang kantor ({jamPulang} WIB).</li>
                <li><strong>Di Luar Jam Operasional:</strong> Scan sebelum jam buka presensi atau setelah jam pulang kantor ditolak otomatis oleh sistem.</li>
              </ul>
            </div>
          </div>

          {/* Modal Footer */}
          <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-[11px] text-slate-500">
              <Info className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>Perubahan koordinat dan radius akan langsung aktif untuk seluruh aparatur desa.</span>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 sm:flex-none px-4 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-semibold text-slate-700 cursor-pointer transition-colors"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving || !koordinatSiap}
                className="flex-1 sm:flex-none px-5 py-2 bg-[#006338] hover:bg-[#004d2b] text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer shadow-xs transition-all disabled:opacity-50"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{saving ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
