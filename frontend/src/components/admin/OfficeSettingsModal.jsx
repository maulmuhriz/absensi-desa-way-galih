import { useState } from 'react';
import { Sliders, MapPin, Check, Info, Lock } from 'lucide-react';
import adminService from '../../services/adminService';

export default function OfficeSettingsModal({ isOpen, onClose, currentSettings, onSaved }) {
  const [radius, setRadius] = useState(currentSettings?.radius_meter || 50);
  const [gpsTolerance, setGpsTolerance] = useState(currentSettings?.toleransi_terlambat_menit || 15);
  const [jamMulai, setJamMulai] = useState('07:00');
  const [jamMasuk, setJamMasuk] = useState(currentSettings?.jam_masuk?.substring(0, 5) || '08:00');
  const [autoLock, setAutoLock] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  if (!isOpen) return null;

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await adminService.updateOfficeSettings({
        radius_meter: parseInt(radius, 10),
        jam_masuk: jamMasuk + ':00',
        toleransi_terlambat_menit: parseInt(gpsTolerance, 10),
      });
      if (onSaved) onSaved(res.data);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal menyimpan pengaturan.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-100 overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-slate-100 flex items-start justify-between">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-50 text-[#004d2b] border border-emerald-100">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Pengaturan Batas Radius & Jam Kerja
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Konfigurasi koordinat Balai Desa Way Galih, toleransi geofencing presensi, dan jam masuk kerja aparatur.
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
        <form onSubmit={handleSave} className="p-6 space-y-6">
          {error && (
            <div className="p-3 bg-red-50 text-red-700 text-xs rounded-xl border border-red-200">
              {error}
            </div>
          )}

          {/* Section 1 */}
          <div>
            <h3 className="text-xs font-bold text-slate-800 flex items-center gap-2 mb-3">
              <span className="w-4 h-4 rounded-full bg-slate-100 text-slate-700 text-[10px] flex items-center justify-center font-bold">
                1
              </span>
              Pengaturan Geofencing & Titik Lokasi Kantor
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Coordinates */}
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 block">
                  Titik Koordinat Kantor (Latitude / Longitude)
                </label>
                <div className="relative">
                  <input
                    type="text"
                    disabled
                    value="-5.372102°, 105.328911°"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-700 cursor-not-allowed pr-24"
                  />
                  <span className="absolute right-2 top-2 px-2 py-0.5 rounded text-[10px] font-bold bg-slate-200 text-slate-600 flex items-center gap-1">
                    <Lock className="w-2.5 h-2.5" /> TERKUNCI
                  </span>
                </div>
                <p className="text-[10px] text-slate-400">Titik koordinat acuan Balai Desa Way Galih</p>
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
                    max="500"
                    value={radius}
                    onChange={(e) => setRadius(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-emerald-600 pr-24"
                  />
                  <span className="absolute right-2 top-2 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                    Radius Aktif
                  </span>
                </div>
                <p className="text-[10px] text-slate-400">Aparatur wajib berada dalam radius ini saat presensi scan QR</p>
              </div>

              {/* GPS Tolerance */}
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 block">
                  Toleransi GPS RTK / Akurasi Minimal
                </label>
                <div className="relative flex items-center">
                  <input
                    type="number"
                    min="5"
                    max="100"
                    value={gpsTolerance}
                    onChange={(e) => setGpsTolerance(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-emerald-600 pr-14"
                  />
                  <span className="absolute right-3 text-xs text-slate-400 font-medium">Meter</span>
                </div>
                <p className="text-[10px] text-slate-400">Toleransi margin drift sinyal GPS smartphone</p>
              </div>

              {/* Perimeter Buffer Info Card */}
              <div className="p-3 bg-emerald-50/70 border border-emerald-100 rounded-xl flex items-start gap-3">
                <div className="p-2 rounded-lg bg-emerald-600 text-white shrink-0">
                  <MapPin className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-emerald-950">Perimeter Buffer {radius} Meter</h4>
                  <p className="text-[11px] text-emerald-800/80 leading-relaxed mt-0.5">
                    Menjangkau Aula, Ruang BPD, & Lobi Pelayanan Desa Way Galih.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Section 2 */}
          <div className="pt-4 border-t border-slate-100">
            <h3 className="text-xs font-bold text-slate-800 flex items-center gap-2 mb-3">
              <span className="w-4 h-4 rounded-full bg-slate-100 text-slate-700 text-[10px] flex items-center justify-center font-bold">
                2
              </span>
              Pengaturan Jam Presensi Masuk
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 block">
                  Jam Mulai Presensi
                </label>
                <div className="relative flex items-center">
                  <input
                    type="text"
                    value={`${jamMulai} WIB`}
                    onChange={(e) => setJamMulai(e.target.value.replace(' WIB', ''))}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
                  />
                </div>
                <p className="text-[10px] text-slate-400">Awal sesi presensi pagi</p>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 block">
                  Batas Masuk Normal
                </label>
                <div className="relative flex items-center">
                  <input
                    type="text"
                    value={`${jamMasuk} WIB`}
                    onChange={(e) => setJamMasuk(e.target.value.replace(' WIB', ''))}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
                  />
                </div>
                <p className="text-[10px] text-slate-400">Target jam masuk tepat waktu</p>
              </div>
            </div>

            {/* Toggle Lock */}
            <div className="mt-4 p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-slate-200 text-slate-600">
                  <Lock className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-800">Kunci Otomatis Presensi Masuk</p>
                  <p className="text-[11px] text-slate-500">Nonaktifkan presensi masuk setelah pukul 11:00 WIB</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAutoLock(!autoLock)}
                className={`w-11 h-6 flex items-center rounded-full p-1 cursor-pointer transition-colors ${
                  autoLock ? 'bg-emerald-600 justify-end' : 'bg-slate-300 justify-start'
                }`}
              >
                <div className="w-4 h-4 rounded-full bg-white shadow-xs"></div>
              </button>
            </div>
          </div>

          {/* Modal Footer */}
          <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-[11px] text-slate-500">
              <Info className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>Perubahan kebijakan akan langsung tersinkronisasi ke seluruh perangkat aparatur.</span>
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
                disabled={saving}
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
