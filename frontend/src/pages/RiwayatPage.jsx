import { Calendar } from 'lucide-react';

export default function RiwayatPage() {
  return (
    <div className="p-5 space-y-4">
      {/* Header Riwayat (Mockup Hal 15) */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Riwayat Presensi Masuk
          </h2>
          <p className="text-xs text-slate-500">Periode 01-30 Juni</p>
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 rounded-xl text-xs font-semibold text-slate-700 cursor-pointer">
          <Calendar className="w-3.5 h-3.5 text-[#006338]" />
          <span>Juni 2026</span>
        </div>
      </div>

      {/* History Sample Items */}
      <div className="space-y-3">
        <div className="p-4 bg-white rounded-2xl border border-slate-100 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-800">21 Jun 2026</p>
            <p className="text-[11px] text-slate-500">07:28 WIB • Tepat Waktu</p>
          </div>
          <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-lg border border-emerald-200">
            HADIR
          </span>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-100 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-800">20 Jun 2026</p>
            <p className="text-[11px] text-slate-500">08:12 WIB • Terlambat 12 Mnt</p>
          </div>
          <span className="px-2.5 py-1 bg-amber-50 text-amber-700 text-xs font-bold rounded-lg border border-amber-200">
            TERLAMBAT
          </span>
        </div>
      </div>
    </div>
  );
}

