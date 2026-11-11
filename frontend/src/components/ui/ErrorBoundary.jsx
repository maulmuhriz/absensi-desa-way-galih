import { Component } from 'react';
import { RotateCw, AlertTriangle } from 'lucide-react';
import LogoDesa from './LogoDesa';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  handleReload = () => {
    localStorage.removeItem('auth_user');
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#f4f6fa] flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 text-center border border-slate-200/90 shadow-xl space-y-4">
            <div className="flex justify-center mb-2">
              <LogoDesa className="w-16 h-20 drop-shadow-xs" />
            </div>
            <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto border border-amber-200/80">
              <AlertTriangle className="w-6 h-6 stroke-[2]" />
            </div>
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">
              Sesi Memerlukan Pembaruan
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Terjadi kendala saat memuat antarmuka. Silakan muat ulang halaman untuk memperbarui sesi aplikasi Anda.
            </p>
            {this.state.error && (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-left text-[11px] font-mono text-slate-600 break-all max-h-24 overflow-y-auto">
                {this.state.error?.message || String(this.state.error)}
              </div>
            )}
            <div className="pt-2">
              <button
                type="button"
                onClick={this.handleReload}
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 bg-[#006338] hover:bg-[#004d2b] active:scale-95 text-white text-xs font-bold rounded-2xl transition-all cursor-pointer shadow-md shadow-[#006338]/20"
              >
                <RotateCw className="w-4 h-4" />
                <span>Muat Ulang Aplikasi</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
