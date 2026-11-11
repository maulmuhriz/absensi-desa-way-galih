import { useState, useRef } from 'react';
import { X, QrCode, Printer, Download, Copy, Check, Sparkles, Building2, MapPin } from 'lucide-react';

export default function OfficeQrCodeModal({ isOpen, onClose, office }) {
  const [copied, setCopied] = useState(false);
  const printRef = useRef(null);

  if (!isOpen) return null;

  const qrValue = office?.qr_code_value || 'WAY-GALIH-PRESENSI-2026';
  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=350x350&margin=12&data=${encodeURIComponent(qrValue)}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(qrValue);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = async () => {
    try {
      const response = await fetch(qrImageUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `QR-Presensi-${office?.nama || 'Way-Galih'}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch {
      window.open(qrImageUrl, '_blank');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/80 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative z-10 w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-emerald-50/50">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#006338] text-white">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 leading-tight">
                QR Code Presensi Kantor
              </h3>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                {office?.nama || 'Pemerintah Desa Way Galih'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-slate-200/70 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Printable Card Area */}
        <div ref={printRef} className="p-6 space-y-4 text-center bg-white">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200/80">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>Radius Geofence: {office?.radius_meter || 50} Meter Aktif</span>
          </div>

          {/* QR Code Container */}
          <div className="mx-auto w-64 h-64 p-3 bg-white rounded-2xl border-2 border-emerald-500/30 shadow-md flex items-center justify-center relative group">
            <img
              src={qrImageUrl}
              alt="QR Code Presensi Balai Desa"
              className="w-full h-full object-contain rounded-xl"
            />
          </div>

          {/* Code Value & Copy */}
          <div className="space-y-1">
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider font-mono">
              NILAI TOKEN / QR PAYLOAD:
            </p>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-slate-100 rounded-xl font-mono text-xs font-bold text-slate-800 border border-slate-200">
              <span>{qrValue}</span>
              <button
                type="button"
                onClick={handleCopy}
                className="text-slate-400 hover:text-slate-700 cursor-pointer transition-colors"
                title="Salin Kode QR"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          <p className="text-xs text-slate-500 leading-relaxed max-w-xs mx-auto">
            Pajang atau cetak QR Code ini di dinding lobi Kantor Balai Desa untuk dipindai oleh aparatur desa saat jam masuk kerja.
          </p>
        </div>

        {/* Action Buttons Footer */}
        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/80 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleDownload}
            className="flex-1 py-2.5 px-3 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-2xs"
          >
            <Download className="w-4 h-4 text-emerald-700" />
            <span>Unduh Gambar</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="flex-1 py-2.5 px-3 bg-[#006338] hover:bg-[#004d2b] text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-2xs"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak QR (A4)</span>
          </button>
        </div>
      </div>
    </div>
  );
}
