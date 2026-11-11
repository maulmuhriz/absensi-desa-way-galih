export default function Badge({
  status = 'HADIR',
  children,
  className = '',
  size = 'md',
}) {
  const norm = String(children || status).toUpperCase();

  let colorClasses = 'bg-slate-100 text-slate-700';
  let dotColor = 'bg-slate-400';

  if (norm.includes('HADIR') || norm === 'VALID' || norm.includes('TEPAT WAKTU')) {
    colorClasses = 'bg-emerald-50 text-emerald-950';
    dotColor = 'bg-emerald-600';
  } else if (norm.includes('TERLAMBAT') || norm.includes('BELUM')) {
    colorClasses = 'bg-amber-50 text-amber-950';
    dotColor = 'bg-amber-500';
  } else if (norm.includes('SAKIT') || norm.includes('DITOLAK')) {
    colorClasses = 'bg-rose-50 text-rose-950';
    dotColor = 'bg-rose-600';
  } else if (norm.includes('IZIN') || norm.includes('CUTI') || norm.includes('DINAS')) {
    colorClasses = 'bg-blue-50 text-blue-950';
    dotColor = 'bg-blue-600';
  }

  const sizeClasses =
    size === 'sm'
      ? 'px-2 py-0.5 text-[10px]'
      : 'px-2.5 py-1 text-xs';

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-semibold rounded-md ${colorClasses} ${sizeClasses} ${className}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`}></span>
      <span>{children || status}</span>
    </span>
  );
}

