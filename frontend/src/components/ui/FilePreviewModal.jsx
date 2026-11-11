import { useState } from 'react';
import { X, ExternalLink, Download, FileText, ZoomIn, ZoomOut, Image as ImageIcon } from 'lucide-react';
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

  if (!isOpen || !fileUrl) return null;

  // Resolve url & downloadUrl
  const rawUrl = typeof fileUrl === 'object' ? fileUrl.url : fileUrl;
  const rawDownload = typeof fileUrl === 'object' ? (fileUrl.downloadUrl || fileUrl.url) : (explicitDownloadUrl || rawUrl);

  const fullUrl = getFullStorageUrl(rawUrl);
  const fullDownloadUrl = getFullStorageUrl(rawDownload);

  const isPdf = /\.pdf(\?.*)?$/i.test(fullUrl) || /format=pdf/i.test(fullUrl);
  const isImage = !isPdf && /\.(jpe?g|png|webp|gif|bmp|svg)(\?.*)?$/i.test(fullUrl);

  // Cloudinary CDN URLs block raw PDF delivery (401 ACL failure) by default.
  // Converting .pdf to .jpg lets Cloudinary render the document pages as high-resolution images cleanly.
  const isCloudinaryCdn = fullUrl.includes('res.cloudinary.com');
  const cloudinaryDocImage = isCloudinaryCdn && isPdf
    ? fullUrl.replace(/\.pdf(\?.*)?$/i, '.jpg$1')
    : null;

  const handleDownload = () => {
    let target = fullDownloadUrl || fullUrl;
    if (target.includes('api.cloudinary.com') && !target.includes('attachment=1')) {
      target += '&attachment=1';
    }
    const link = document.createElement('a');
    link.href = target;
    link.target = '_blank';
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
            {(isImage || cloudinaryDocImage) && (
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
          {cloudinaryDocImage ? (
            /* Render Cloudinary PDF as high-resolution visual document image to avoid 401 ACL deny */
            <div className="overflow-auto max-h-[70vh] flex flex-col items-center justify-center gap-2">
              <img
                src={cloudinaryDocImage}
                alt="Pratinjau Dokumen PDF"
                style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
                className="max-h-[65vh] object-contain rounded-xl shadow-md border border-slate-200 transition-transform duration-150 bg-white"
                onError={() => setLoadError(true)}
              />
              <span className="text-[10px] text-slate-400 font-medium">
                Pratinjau dokumen terotentikasi • Klik Unduh untuk menyimpan berkas asli
              </span>
            </div>
          ) : isImage ? (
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
            <div className="w-full h-[65vh] rounded-xl overflow-hidden shadow-md border border-slate-200 bg-white">
              <iframe
                src={`${fullUrl}#toolbar=1`}
                title="Pratinjau PDF"
                className="w-full h-full border-0"
                onError={() => setLoadError(true)}
              />
            </div>
          ) : (
            <div className="text-center p-8 bg-white border border-slate-200 rounded-2xl max-w-sm space-y-3 shadow-xs">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-800 flex items-center justify-center mx-auto">
                <FileText className="w-6 h-6" />
              </div>
              <h4 className="font-bold text-slate-800 text-sm">Dokumen Terproteksi</h4>
              <p className="text-xs text-slate-500">
                Dokumen siap diunduh atau dibuka langsung melalui tautan aman terautentikasi server desa.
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
