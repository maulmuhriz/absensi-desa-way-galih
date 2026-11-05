import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import LogoDesa from '../components/ui/LogoDesa';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Headphones, ChevronDown, UserCheck, ShieldX, UserX } from 'lucide-react';
import ContactSekdesModal from '../components/ui/ContactSekdesModal';
import WhitelistRejectionModal from '../components/ui/WhitelistRejectionModal';

export default function LoginPage() {
  const { user, loginWithGoogle, simulateLogin, authError, clearAuthError, loading } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [showContactModal, setShowContactModal] = useState(false);
  const [showDevSwitcher, setShowDevSwitcher] = useState(false);
  const googleBtnRef = useRef(null);

  // If already authenticated, redirect to home
  useEffect(() => {
    if (user) {
      navigate('/', { replace: true });
    }
  }, [user, navigate]);

  // Load Google Identity Services if client ID is configured
  useEffect(() => {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    if (!clientId) return;

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if (window.google && googleBtnRef.current) {
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: async (response) => {
            const res = await loginWithGoogle(response.credential);
            if (res.success) {
              showToast(`Selamat datang, ${res.user.name}!`, 'success');
              navigate('/');
            }
          },
        });
        window.google.accounts.id.renderButton(googleBtnRef.current, {
          theme: 'outline',
          size: 'large',
          width: '100%',
          text: 'continue_with',
          shape: 'pill',
        });
      }
    };
    document.body.appendChild(script);

    return () => {
      if (document.body.contains(script)) {
        document.body.removeChild(script);
      }
    };
  }, [loginWithGoogle, navigate, showToast]);

  const handleSimulatedLogin = (roleType) => {
    const res = simulateLogin(roleType);
    if (res.success) {
      showToast(`Login berhasil sebagai ${res.user.name} (${res.user.jabatan})`, 'success');
      navigate('/');
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f6fa] flex flex-col justify-center items-center p-4">
      {/* Centered Login Card (Mockup Hal 11) */}
      <div className="w-full max-w-sm bg-white rounded-3xl shadow-xl shadow-slate-200/60 p-7 text-center border border-slate-100/90 relative">
        {/* Village Emblem / Logo */}
        <div className="flex justify-center mb-4">
          <LogoDesa className="w-20 h-24 drop-shadow-sm" />
        </div>

        {/* Title & Subtitle */}
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">
          Selamat Datang!
        </h1>
        <p className="mt-2 text-xs font-semibold text-slate-600 leading-relaxed px-2">
          Sistem Presensi Digital Pemerintah Desa Way Galih
        </p>
        <p className="text-[11px] text-slate-500 font-medium">
          Kecamatan Tanjung Bintang, Lampung Selatan
        </p>

        {/* Google Sign-In Action (Mockup Hal 8 & 11) */}
        <div className="mt-7 space-y-3">
          {/* Container for real Google GIS button if client ID is set */}
          <div ref={googleBtnRef} className="w-full flex justify-center empty:hidden" />

          {/* Fallback Native/Custom Google Button matching mockup */}
          <button
            onClick={() => handleSimulatedLogin('kades')}
            disabled={loading}
            type="button"
            className="w-full flex items-center justify-center gap-3 py-3 px-4 bg-white hover:bg-slate-50 active:bg-slate-100 border border-slate-300 rounded-2xl shadow-xs text-slate-800 font-bold text-sm transition-all transform active:scale-[0.98] cursor-pointer"
          >
            {/* Google official 4-color SVG */}
            <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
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
        </div>

        {/* Support & Secretary Assistance (Mockup Hal 11) */}
        <div className="mt-8 pt-4 border-t border-slate-100 text-center">
          <button
            type="button"
            onClick={() => setShowContactModal(true)}
            className="inline-flex items-center gap-1.5 text-xs text-emerald-800 font-bold bg-emerald-50/90 hover:bg-emerald-100/90 px-3.5 py-2 rounded-full transition-colors cursor-pointer"
          >
            <Headphones className="w-3.5 h-3.5 text-[#006338]" />
            <span>Mengalami kendala? Hubungi Operator / Sekdes</span>
          </button>
          <p className="text-[11px] text-slate-500 mt-2 font-medium">
            Jam Layanan Kantor: 08.00 - 15.30 WIB
          </p>
        </div>

        {/* Footer Copyright */}
        <p className="mt-6 text-[10px] text-slate-400 font-medium">
          Pemerintah Desa Way Galih © 2026. Hak Cipta Dilindungi.
        </p>
      </div>

      {/* Developer / Testing Account Preset Drawer */}
      <div className="mt-4 max-w-sm w-full">
        <button
          type="button"
          onClick={() => setShowDevSwitcher(!showDevSwitcher)}
          className="mx-auto flex items-center gap-1.5 text-[11px] text-slate-500 hover:text-slate-700 bg-white/70 px-3 py-1.5 rounded-full border border-slate-200/60 shadow-2xs transition-colors"
        >
          <span>Pilih Akun Uji Coba (PRD Test Cases)</span>
          <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showDevSwitcher ? 'rotate-180' : ''}`} />
        </button>

        {showDevSwitcher && (
          <div className="mt-2 bg-white rounded-2xl p-3 border border-slate-200/80 shadow-md text-xs space-y-1.5 animate-in fade-in duration-150">
            <p className="text-[10px] uppercase font-bold text-slate-400 px-2 pb-1 border-b border-slate-100">
              Skenario Akun PRD (FR-AUTH-01 s/d 10)
            </p>
            <button
              onClick={() => handleSimulatedLogin('kades')}
              className="w-full text-left p-2 rounded-xl hover:bg-emerald-50 text-slate-700 flex items-center justify-between"
            >
              <div className="flex items-center gap-2">
                <UserCheck className="w-3.5 h-3.5 text-[#006338]" />
                <span className="font-semibold">Ohyul (Kepala Desa)</span>
              </div>
              <span className="text-[10px] bg-emerald-100 text-[#006338] px-1.5 py-0.5 rounded font-bold">
                Admin + Pegawai
              </span>
            </button>

            <button
              onClick={() => handleSimulatedLogin('sekdes')}
              className="w-full text-left p-2 rounded-xl hover:bg-emerald-50 text-slate-700 flex items-center justify-between"
            >
              <div className="flex items-center gap-2">
                <UserCheck className="w-3.5 h-3.5 text-[#006338]" />
                <span className="font-semibold">Sekdes Way Galih</span>
              </div>
              <span className="text-[10px] bg-emerald-100 text-[#006338] px-1.5 py-0.5 rounded font-bold">
                Admin + Pegawai
              </span>
            </button>

            <button
              onClick={() => handleSimulatedLogin('pegawai')}
              className="w-full text-left p-2 rounded-xl hover:bg-emerald-50 text-slate-700 flex items-center justify-between"
            >
              <div className="flex items-center gap-2">
                <UserCheck className="w-3.5 h-3.5 text-blue-600" />
                <span className="font-semibold">Budi Santoso (Kaur)</span>
              </div>
              <span className="text-[10px] bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded font-bold">
                Pegawai
              </span>
            </button>

            <button
              onClick={() => handleSimulatedLogin('unwhitelisted')}
              className="w-full text-left p-2 rounded-xl hover:bg-red-50 text-red-700 flex items-center justify-between"
            >
              <div className="flex items-center gap-2">
                <ShieldX className="w-3.5 h-3.5 text-red-600" />
                <span className="font-medium">Uji Tolak: Belum Whitelist</span>
              </div>
              <span className="text-[10px] bg-red-100 text-red-700 px-1.5 py-0.5 rounded font-bold">
                FR-AUTH-03
              </span>
            </button>

            <button
              onClick={() => handleSimulatedLogin('disabled')}
              className="w-full text-left p-2 rounded-xl hover:bg-amber-50 text-amber-800 flex items-center justify-between"
            >
              <div className="flex items-center gap-2">
                <UserX className="w-3.5 h-3.5 text-amber-600" />
                <span className="font-medium">Uji Tolak: Akun Dinonaktifkan</span>
              </div>
              <span className="text-[10px] bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded font-bold">
                FR-AUTH-07
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Modal: Bantuan Kontak Sekdes / Operator */}
      <ContactSekdesModal
        isOpen={showContactModal}
        onClose={() => setShowContactModal(false)}
      />

      {/* Modal: Penolakan Whitelist / Akun Nonaktif */}
      <WhitelistRejectionModal
        error={authError}
        onClose={clearAuthError}
        onContactSekdes={() => setShowContactModal(true)}
      />
    </div>
  );
}
