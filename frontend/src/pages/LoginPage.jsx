import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import LogoDesa from '../components/ui/LogoDesa';
import { useAuth } from '../context/AuthContext';
import { HelpCircle } from 'lucide-react';

export default function LoginPage() {
  const { mockLogin } = useAuth();
  const navigate = useNavigate();
  const [error] = useState('');

  const handleGoogleLogin = () => {
    // Development fallback mock login as requested in PRD (Ohyul - Kepala Desa)
    mockLogin('Admin');
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-[#f4f6fa] flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-white rounded-3xl shadow-xl shadow-slate-200/60 p-7 text-center border border-slate-100/80">
        {/* Village Logo */}
        <div className="flex justify-center mb-4">
          <LogoDesa className="w-20 h-24 drop-shadow-sm" />
        </div>

        {/* Title & Subtitle */}
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">
          Selamat Datang!
        </h1>
        <p className="mt-2 text-xs font-semibold text-slate-600 leading-relaxed">
          Sistem Presensi Digital Pemerintah Desa Way Galih
        </p>
        <p className="text-[11px] text-slate-500 font-medium">
          Kecamatan Tanjung Bintang, Lampung Selatan
        </p>

        {error && (
          <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-600">
            {error}
          </div>
        )}

        {/* Google Sign In Button (Mockup Hal 8 & 11) */}
        <button
          onClick={handleGoogleLogin}
          type="button"
          className="mt-6 w-full flex items-center justify-center gap-3 py-3 px-4 bg-white hover:bg-slate-50 border border-slate-300 rounded-2xl shadow-xs text-slate-700 font-bold text-sm transition-all transform active:scale-98 cursor-pointer"
        >
          {/* Google 4-color G icon */}
          <svg className="w-5 h-5" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.34 24 12 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
            />
          </svg>
          <span>Lanjutkan dengan Google</span>
        </button>

        {/* Support & Secretary info */}
        <div className="mt-8 pt-4 border-t border-slate-100 text-center">
          <div className="inline-flex items-center gap-1.5 text-xs text-emerald-800 font-semibold bg-emerald-50/80 px-3 py-1.5 rounded-full">
            <HelpCircle className="w-3.5 h-3.5 text-emerald-700" />
            <span>Mengalami kendala? Hubungi Operator / Sekdes</span>
          </div>
          <p className="text-[11px] text-slate-600 mt-2 font-medium">
            Jam Layanan Kantor: 08.00 - 15.30 WIB
          </p>
        </div>

        {/* Footer Copyright */}
        <p className="mt-6 text-[10px] text-slate-500 font-medium">
          Pemerintah Desa Way Galih © 2026. Hak Cipta Dilindungi.
        </p>
      </div>
    </div>
  );
}

