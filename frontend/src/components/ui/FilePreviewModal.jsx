import { useState } from 'react';
import { X, ExternalLink, Download, FileText, ZoomIn, ZoomOut } from 'lucide-react';
import { getFullStorageUrl } from '../../utils/url';

export default function FilePreviewModal({ isOpen, onClose, fileUrl, title = 'Pratinjau Berkas', subtitle = '' }) {
  const [zoom, setZoom] = useState(1);

  if (!isOpen || !fileUrl) return null;

  const fullUrl = getFullStorageUrl(fileUrl);
  const isImage = /\.(jpe?g|png|webp|gif|bmp|svg)(\?.*)?$/i.test(fullUrl);
  const isPdf = /\.pdf(\?.*)?$/i.test(fullUrl);

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = fullUrl;
    link.target = '_blank';
    link.download = fullUrl.split('/').pop() || 'berkas';
    link.click();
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
                  className="p-1 hover:bg-slate-100 rounded text-slate-600"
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
                  className="p-1 hover:bg-slate-100 rounded text-slate-600"
                  title="Perbesar"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => window.open(fullUrl, '_blank')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 transition-colors shadow-2xs"
            >
              <ExternalLink className="w-3.5 h-3.5 text-emerald-700" />
              <span className="hidden sm:inline">Buka Tab Baru</span>
            </button>

            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#006338] hover:bg-[#004d2b] text-white rounded-xl text-xs font-semibold transition-colors shadow-2xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Unduh</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl hover:bg-slate-200/70 text-slate-400 hover:text-slate-700 transition-colors ml-1"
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
                className="max-h-[65vh] object-contain rounded-xl shadow-md border border-slate-200 transition-transform duration-150"
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.parentElement.innerHTML = `<div class="p-6 text-center text-xs text-rose-600 font-semibold bg-rose-50 border border-rose-200 rounded-xl">Gagal memuat gambar. Pastikan file tersimpan pada storage server.</div>`;
                }}
              />
            </div>
          ) : isPdf ? (
            <div className="w-full h-[65vh] rounded-xl overflow-hidden shadow-md border border-slate-200 bg-white">
              <iframe
                src={`${fullUrl}#toolbar=1`}
                title="Pratinjau PDF"
                className="w-full h-full border-0"
              />
            </div>
          ) : (
            <div className="text-center p-8 bg-white border border-slate-200 rounded-2xl max-w-sm space-y-3 shadow-xs">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-800 flex items-center justify-center mx-auto">
                <FileText className="w-6 h-6" />
              </div>
              <h4 className="font-bold text-slate-800 text-sm">Format Dokumen</h4>
              <p className="text-xs text-slate-500">
                Berkas tidak dapat dipratinjau langsung di dalam peramban web. Silakan buka di tab baru atau unduh dokumen.
              </p>
              <button
                type="button"
                onClick={() => window.open(fullUrl, '_blank')}
                className="w-full py-2.5 px-4 bg-[#006338] hover:bg-[#004d2b] text-white text-xs font-bold rounded-xl"
              >
                Buka Berkas Sekarang
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
