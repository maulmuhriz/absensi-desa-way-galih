import { useState, useEffect } from 'react';
import { X, ExternalLink, Image as ImageIcon, MapPin, Clock, Camera, CheckCircle2, XCircle, RotateCcw, Loader2 } from 'lucide-react';
import { getFullStorageUrl } from '../../utils/url';
import adminService from '../../services/adminService';

export default function FotoTugasLuarModal({ isOpen, onClose, data, onStatusUpdated }) {
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState(0);
  const [failedImages, setFailedImages] = useState({});
  const [statusVerifikasi, setStatusVerifikasi] = useState('disetujui');
  const [alasanPenolakan, setAlasanPenolakan] = useState('');
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [rejectReasonInput, setRejectReasonInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionError, setActionError] = useState(null);

  useEffect(() => {
    if (data) {
      setStatusVerifikasi(data.status_verifikasi || 'disetujui');
      setAlasanPenolakan(data.alasan_penolakan || '');
      setShowRejectForm(false);
      setRejectReasonInput('');
      setActionError(null);
    }
  }, [data]);

  if (!isOpen || !data) return null;

  const handleReject = async (e) => {
    e.preventDefault();
    if (!rejectReasonInput.trim()) {
      setActionError('Alasan penolakan wajib diisi agar pegawai mengetahui alasannya.');
      return;
    }

    setIsSubmitting(true);
    setActionError(null);

    try {
      const res = await adminService.verifikasiTugasLuar(data.id, {
        action: 'tolak',
        alasan_penolakan: rejectReasonInput.trim(),
      });

      setStatusVerifikasi('ditolak');
      setAlasanPenolakan(rejectReasonInput.trim());
      setShowRejectForm(false);

      if (onStatusUpdated) {
        onStatusUpdated({
          ...data,
          status: 'tidak_hadir',
          status_verifikasi: 'ditolak',
          alasan_penolakan: rejectReasonInput.trim(),
          diverifikasi_oleh_nama: res.data?.diverifikasi_oleh_nama,
        });
      }
    } catch (err) {
      setActionError(err.response?.data?.message || 'Gagal menolak presensi tugas luar.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleApprove = async () => {
    setIsSubmitting(true);
    setActionError(null);

    try {
      const res = await adminService.verifikasiTugasLuar(data.id, {
        action: 'setujui',
      });

      setStatusVerifikasi('disetujui');
      setAlasanPenolakan('');
      setShowRejectForm(false);

      if (onStatusUpdated) {
        onStatusUpdated({
          ...data,
          status: 'hadir',
          status_verifikasi: 'disetujui',
          alasan_penolakan: null,
          diverifikasi_oleh_nama: res.data?.diverifikasi_oleh_nama,
        });
      }
    } catch (err) {
      setActionError(err.response?.data?.message || 'Gagal menyetujui presensi tugas luar.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Normalise photos list
  const photos = [];

  if (Array.isArray(data.foto_tugas_luar) && data.foto_tugas_luar.length > 0) {
    data.foto_tugas_luar.forEach((f) => {
      photos.push({
        id: f.id,
        tipe: f.tipe || 'Dokumentasi Tugas Lapangan',
        url: getFullStorageUrl(f.url || f.file_path),
      });
    });
  }

  // Also include foto_selfie_url if provided and not duplicated
  if (data.foto_selfie_url) {
    const selfieUrl = getFullStorageUrl(data.foto_selfie_url);
    if (!photos.some((p) => p.url === selfieUrl)) {
      photos.push({
        id: 'selfie',
        tipe: 'Foto Selfie Presensi',
        url: selfieUrl,
      });
    }
  }

  const activePhoto = photos[selectedPhotoIndex] || photos[0];
  const isCurrentFailed = activePhoto ? failedImages[activePhoto.url] : false;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/80 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative z-10 w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800">
                TUGAS LUAR KANTOR
              </span>
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                Dokumentasi Bukti Lapangan
              </h3>
            </div>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              {data.name || data.user?.name || 'Aparatur Desa'} • {data.unit_kerja || data.user?.unit_kerja || 'Pemerintah Desa Way Galih'}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-slate-200/70 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {/* Metadata pill bar */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 p-3 bg-slate-50 rounded-xl border border-slate-200/60 text-xs">
            <div className="flex items-center gap-2 text-slate-600">
              <Clock className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
              <span>Waktu: <strong className="text-slate-800">{data.waktu || data.jam_masuk || '-'}</strong></span>
            </div>
            <div className="flex items-center gap-2 text-slate-600">
              <MapPin className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
              <span className="truncate">Lokasi: <strong className="text-slate-800">{data.lokasi_label || data.keterangan || 'Wilayah Luar'}</strong></span>
            </div>
            <div className="col-span-2 sm:col-span-1 flex items-center gap-2 text-slate-600">
              <ImageIcon className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
              <span>Jumlah Foto: <strong className="text-slate-800">{photos.length} Berkas</strong></span>
            </div>
          </div>

          {/* Photo Preview Stage */}
          {photos.length === 0 ? (
            <div className="p-8 text-center bg-slate-50 border border-dashed border-slate-200 rounded-2xl space-y-2">
              <ImageIcon className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-xs font-semibold text-slate-600">
                Tidak ada file foto dokumentasi lapangan yang terunggah.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Main Photo Display */}
              <div className="relative rounded-2xl overflow-hidden bg-slate-950 flex items-center justify-center min-h-[300px] max-h-[460px] border border-slate-200 group">
                {!isCurrentFailed ? (
                  <img
                    src={activePhoto.url}
                    alt={activePhoto.tipe}
                    className="w-full h-auto max-h-[440px] object-contain"
                    onError={() => {
                      setFailedImages((prev) => ({ ...prev, [activePhoto.url]: true }));
                    }}
                  />
                ) : (
                  <div className="p-8 text-center text-white space-y-2">
                    <Camera className="w-12 h-12 text-slate-500 mx-auto stroke-1" />
                    <p className="text-xs font-semibold text-slate-300">
                      Gambar belum dapat dimuat dari URL penyimpanan.
                    </p>
                    <p className="text-[11px] font-mono text-slate-400 break-all max-w-md mx-auto">
                      {activePhoto.url}
                    </p>
                  </div>
                )}
                
                {/* Photo Tag Badge */}
                <div className="absolute top-3 left-3 px-3 py-1 rounded-lg bg-black/60 backdrop-blur-xs text-white text-[11px] font-semibold border border-white/10">
                  {activePhoto.tipe}
                </div>

                {/* External Link Button */}
                <button
                  type="button"
                  onClick={() => window.open(activePhoto.url, '_blank')}
                  className="absolute top-3 right-3 p-2 rounded-lg bg-black/60 hover:bg-black/80 backdrop-blur-xs text-white text-xs font-semibold transition-all cursor-pointer shadow-md border border-white/10"
                  title="Buka berkas di tab baru"
                >
                  <ExternalLink className="w-4 h-4" />
                </button>
              </div>

              {/* Thumbnails Row if more than 1 photo */}
              {photos.length > 1 && (
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {photos.map((item, idx) => {
                    const isFailed = failedImages[item.url];
                    return (
                      <button
                        key={item.id || idx}
                        type="button"
                        onClick={() => setSelectedPhotoIndex(idx)}
                        className={`relative w-16 h-16 rounded-xl overflow-hidden shrink-0 border-2 transition-all cursor-pointer bg-slate-800 flex items-center justify-center ${
                          selectedPhotoIndex === idx
                            ? 'border-[#006338] ring-2 ring-[#006338]/20 scale-102'
                            : 'border-slate-200 opacity-70 hover:opacity-100'
                        }`}
                      >
                        {!isFailed ? (
                          <img
                            src={item.url}
                            alt=""
                            className="w-full h-full object-cover"
                            onError={() => {
                              setFailedImages((prev) => ({ ...prev, [item.url]: true }));
                            }}
                          />
                        ) : (
                          <div className="flex flex-col items-center justify-center text-slate-400 text-[10px]">
                            <Camera className="w-5 h-5 text-slate-400" />
                            <span className="font-bold mt-0.5">#{idx + 1}</span>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Alasan / Catatan tugas luar */}
          {data.alasan_manual && (
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs">
              <span className="font-bold text-slate-700 block mb-0.5">Catatan Penugasan / Kegiatan:</span>
              <p className="text-slate-600 leading-relaxed">{data.alasan_manual}</p>
            </div>
          )}

          {/* Verification Status & Admin Control Section */}
          <div className="pt-2 border-t border-slate-100 space-y-3">
            {/* Status Info Banner */}
            {statusVerifikasi === 'ditolak' ? (
              <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-rose-800">
                    <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span className="text-xs font-bold">Status: Presensi Tugas Luar Ditolak</span>
                  </div>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-rose-100 text-rose-700">
                    Tidak Hadir
                  </span>
                </div>
                {alasanPenolakan && (
                  <p className="text-xs text-rose-700 bg-white/70 p-2 rounded-lg border border-rose-100 leading-relaxed">
                    <strong>Alasan Penolakan:</strong> {alasanPenolakan}
                  </p>
                )}
                {onStatusUpdated && (
                  <div className="pt-1 flex justify-end">
                    <button
                      type="button"
                      onClick={handleApprove}
                      disabled={isSubmitting}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:border-emerald-600 text-slate-700 hover:text-emerald-700 text-xs font-bold transition-all shadow-2xs cursor-pointer disabled:opacity-50"
                    >
                      {isSubmitting ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <RotateCcw className="w-3.5 h-3.5" />
                      )}
                      <span>Pulihkan / Terima Hadir</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <div>
                    <p className="text-xs font-bold text-slate-800">Status Kehadiran: Hadir</p>
                    <p className="text-[11px] text-slate-500">Auto-terima sistem saat aparatur mengunggah foto.</p>
                  </div>
                </div>

                {onStatusUpdated && !showRejectForm && (
                  <button
                    type="button"
                    onClick={() => setShowRejectForm(true)}
                    disabled={isSubmitting}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Tolak Presensi</span>
                  </button>
                )}
              </div>
            )}

            {/* Form Input Alasan Penolakan */}
            {showRejectForm && (
              <form onSubmit={handleReject} className="p-3.5 bg-rose-50/50 border border-rose-200 rounded-xl space-y-2.5 animate-in fade-in duration-150">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-rose-900">
                    Formulir Penolakan Presensi Tugas Luar
                  </span>
                  <span className="text-[10px] text-rose-600 font-semibold">* Wajib Diisi</span>
                </div>
                <textarea
                  value={rejectReasonInput}
                  onChange={(e) => setRejectReasonInput(e.target.value)}
                  placeholder="Tuliskan catatan alasan penolakan (misal: Bukti foto tidak memperlihatkan kegiatan dinas / lokasi salah)..."
                  rows={2}
                  className="w-full text-xs p-2.5 rounded-lg border border-rose-300 bg-white text-slate-800 focus:outline-hidden focus:ring-1 focus:ring-rose-500 placeholder:text-slate-400"
                />
                {actionError && (
                  <p className="text-[11px] font-semibold text-rose-600">{actionError}</p>
                )}
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowRejectForm(false);
                      setActionError(null);
                    }}
                    disabled={isSubmitting}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Konfirmasi Tolak</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/80 flex items-center justify-between">
          <span className="text-[11px] text-slate-500 font-medium">
            Dokumentasi terotentikasi & terekam di server desa.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold rounded-xl cursor-pointer transition-colors"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
