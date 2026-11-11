import Modal from './Modal';
import { Calendar, CheckCircle2 } from 'lucide-react';
import { formatTeksPeriode } from '../../utils/date';

export default function MonthPickerModal({
  isOpen,
  onClose,
  availableMonths = [],
  selectedMonth,
  onSelectMonth,
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Pilih Bulan Presensi"
      subtitle={`Tahun ${new Date().getFullYear()} (Januari s.d. Desember)`}
    >
      <div className="space-y-2.5 max-h-[60vh] overflow-y-auto pr-1">
        {availableMonths.map((m) => {
          const isSelected = selectedMonth?.key === m.key;
          const periodeStr = formatTeksPeriode(m);

          return (
            <div
              key={m.key}
              onClick={() => {
                onSelectMonth(m);
                onClose();
              }}
              className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between select-none ${
                isSelected
                  ? 'bg-emerald-50/80 border-[#006338] shadow-xs'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    isSelected
                      ? 'bg-[#006338] text-white'
                      : m.isFutureMonth
                      ? 'bg-slate-100 text-slate-400'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p
                      className={`text-xs font-bold ${
                        isSelected
                          ? 'text-[#006338]'
                          : m.isFutureMonth
                          ? 'text-slate-500'
                          : 'text-slate-800'
                      }`}
                    >
                      {m.label}
                    </p>
                    {m.isCurrentMonth && (
                      <span className="px-2 py-0.5 bg-emerald-100 text-[#006338] text-[9px] font-extrabold rounded-full">
                        Bulan Berjalan
                      </span>
                    )}
                    {m.isFutureMonth && (
                      <span className="px-2 py-0.5 bg-slate-100 text-slate-500 text-[9px] font-semibold rounded-full">
                        Belum Dilalui
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {periodeStr}
                  </p>
                </div>
              </div>

              {isSelected && (
                <CheckCircle2 className="w-5 h-5 text-[#006338] shrink-0" />
              )}
            </div>
          );
        })}
      </div>
    </Modal>
  );
}
