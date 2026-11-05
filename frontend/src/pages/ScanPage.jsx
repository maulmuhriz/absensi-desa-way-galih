import { useNavigate } from 'react-router-dom';
import { ArrowLeft, MapPin, Zap } from 'lucide-react';

export default function ScanPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-slate-900 text-white flex flex-col justify-between p-5 relative">
      {/* Top Bar */}
      <div className="flex items-center justify-between z-10">
        <button
          onClick={() => navigate('/')}
          className="p-2.5 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-sm text-white"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-xs font-semibold">
          <MapPin className="w-3.5 h-3.5" />
          <span>Balai Desa Way Galih • 12m (Lokasi Valid)</span>
        </div>
        <button
          type="button"
          className="p-2.5 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-sm text-white"
        >
          <Zap className="w-5 h-5" />
        </button>
      </div>

      {/* Viewfinder Target (Mockup Hal 7 & 13) */}
      <div className="flex flex-col items-center justify-center my-auto">
        <div className="relative w-64 h-64 rounded-3xl border-2 border-emerald-400/80 flex items-center justify-center shadow-lg shadow-emerald-500/20">
          <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-emerald-400 rounded-tl-2xl"></div>
          <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-emerald-400 rounded-tr-2xl"></div>
          <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-emerald-400 rounded-bl-2xl"></div>
          <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-emerald-400 rounded-br-2xl"></div>
          
          {/* Laser scanning line */}
          <div className="w-full h-0.5 bg-emerald-400 shadow-md shadow-emerald-400 animate-pulse"></div>
        </div>

        <p className="mt-6 text-xs text-slate-300 font-medium text-center px-8">
          Posisikan QR Code presensi masuk di dalam kotak
        </p>
      </div>

      {/* Bottom Status */}
      <div className="text-center z-10 pb-6">
        <p className="text-xs text-slate-400 font-medium flex items-center justify-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
          Mencari QR Code Presensi...
        </p>
      </div>
    </div>
  );
}

