import { useState } from 'react';
import { X, ExternalLink, Download, FileText, ZoomIn, ZoomOut } from 'lucide-react';
import { getFullStorageUrl } from '../../utils/url';

export default function FilePreviewModal({
  isOpen,
  onClose,
  fileUrl,
  downloadUrl: explicitDownloadUrl,
  title = 'Pratinjau Berkas',
  subtitle = '',
}) {
  const [zoom, setZoom] = useState(1);
  const [loadError, setLoadError] = useState(false);

  // Catatan: status error & zoom di-reset oleh pemanggil melalui prop `key`
  // yang berubah mengikuti URL berkas. Ini menghindari setState di dalam
  // useEffect (dilarang aturan React 19) sekaligus memastikan kegagalan
  // memuat satu berkas tidak "mewarisi" berkas berikutnya.

  if (!isOpen || !fileUrl) return null;

  // Resolve url & downloadUrl
  const rawUrl = typeof fileUrl === 'object' ? fileUrl.url : fileUrl;
  const rawDownload = typeof fileUrl === 'object' ? (fileUrl.downloadUrl || fileUrl.url) : (explicitDownloadUrl || rawUrl);

  const fullUrl = getFullStorageUrl(rawUrl);
  const fullDownloadUrl = getFullStorageUrl(rawDownload);

  const isPdf = /\.pdf(\?.*)?$/i.test(fullUrl) || /format=pdf/i.test(fullUrl);
  const isImage = !isPdf && /\.(jpe?g|png|webp|gif|bmp|svg)(\?.*)?$/i.test(fullUrl);

  // CATATAN PENTING (perbaikan bug "Pratinjau Berkas" rusak):
  // Sebelumnya PDF Cloudinary dicoba dirender sebagai gambar dengan mengganti
  // akhiran ".pdf" menjadi ".jpg". Trik itu SALAH: Cloudinary menjawab 404
  // untuk URL tersebut, sehingga <img> menampilkan ikon gambar rusak.
  // Yang benar: PDF dirender di dalam <iframe> memakai URL bertanda tangan
  // dari server (Content-Disposition: inline, Content-Type: application/pdf).
  const isCloudinaryCdn = fullUrl.includes('res.cloudinary.com');

  const handleDownload = () => {
    let target = fullDownloadUrl || fullUrl;
    // Cloudinary: pakai URL bertanda tangan dengan attachment agar benar-benar terunduh.
    if (isCloudinaryCdn && !target.includes('attachment=')) {
      target += target.includes('?') ? '&attachment=1' : '?attachment=1';
    }
    const link = document.createElement('a');
    link.href = target;
    link.target = '_blank';
    link.rel = 'noopener';
    link.download = title ? `${title.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf` : 'dokumen_lampiran.pdf';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleOpenNewTab = () => {
    let target = fullDownloadUrl || fullUrl;
    window.open(target, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/80 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative z-10 w-full max-w-3xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
              <FileText className="w-4 h-4 text-emerald-700" />
              <span>{title}</span>
            </h3>
            {subtitle && (
              <p className="text-[11px] sm:text-xs text-slate-500 font-medium mt-0.5">{subtitle}</p>
            )}
          </div>

          <div className="flex items-center gap-2">
            {isImage && (
              <div className="hidden sm:flex items-center gap-1 bg-white border border-slate-200 rounded-lg p-0.5 mr-2">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))}
                  className="p-1 hover:bg-slate-100 rounded text-slate-600 cursor-pointer"
                  title="Perkecil"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="text-[10px] font-mono font-bold text-slate-600 px-1">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(2.5, z + 0.25))}
                  className="p-1 hover:bg-slate-100 rounded text-slate-600 cursor-pointer"
                  title="Perbesar"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={handleOpenNewTab}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 transition-colors shadow-2xs cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5 text-emerald-700" />
              <span className="hidden sm:inline">Buka Tab Baru</span>
            </button>

            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#006338] hover:bg-[#004d2b] text-white rounded-xl text-xs font-semibold transition-colors shadow-2xs cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Unduh</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl hover:bg-slate-200/70 text-slate-400 hover:text-slate-700 transition-colors ml-1 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Viewer */}
        <div className="flex-1 overflow-auto p-4 sm:p-6 bg-slate-100/50 flex items-center justify-center min-h-[350px]">
          {isImage ? (
            <div className="overflow-auto max-h-[70vh] flex items-center justify-center">
              <img
                src={fullUrl}
                alt="Pratinjau Berkas"
                style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
                className="max-h-[65vh] object-contain rounded-xl shadow-md border border-slate-200 transition-transform duration-150 bg-white"
                onError={(e) => {
                  e.target.onerror = null;
                  setLoadError(true);
                }}
              />
            </div>
          ) : isPdf && !loadError ? (
            <div className="w-full h-[65vh] rounded-xl overflow-hidden shadow-md border border-slate-200 bg-white relative">
              <iframe
                src={`${fullUrl}#toolbar=1&navpanes=0&view=FitH`}
                title="Pratinjau PDF"
                className="w-full h-full border-0"
                onError={() => setLoadError(true)}
              />
              <div className="absolute bottom-2 right-2">
                <button
                  type="button"
                  onClick={() => setLoadError(true)}
                  className="px-2.5 py-1.5 bg-slate-900/80 hover:bg-slate-900 text-white text-[10px] font-semibold rounded-lg cursor-pointer backdrop-blur-sm"
                  title="Jika pratinjau tidak muncul (mis. pembatasan browser), gunakan Unduh atau Buka Tab Baru"
                >
                  Pratinjau tidak muncul?
                </button>
              </div>
            </div>
          ) : (
            <div className="text-center p-8 bg-white border border-slate-200 rounded-2xl max-w-sm space-y-3 shadow-xs">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-800 flex items-center justify-center mx-auto">
                <FileText className="w-6 h-6" />
              </div>
              <h4 className="font-bold text-slate-800 text-sm">
                {loadError ? 'Pratinjau Tidak Tersedia' : 'Dokumen Terproteksi'}
              </h4>
              <p className="text-xs text-slate-500">
                {loadError
                  ? 'Berkas tidak dapat ditampilkan langsung di browser ini. Silakan unduh atau buka di tab baru.'
                  : 'Dokumen siap diunduh atau dibuka langsung melalui tautan aman terautentikasi server desa.'}
              </p>
              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleDownload}
                  className="w-full py-2.5 px-4 bg-[#006338] hover:bg-[#004d2b] text-white text-xs font-bold rounded-xl cursor-pointer shadow-xs flex items-center justify-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh Berkas</span>
                </button>
                <button
                  type="button"
                  onClick={handleOpenNewTab}
                  className="w-full py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Buka Tab Baru</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
