export default function Card({
  children,
  className = '',
  variant = 'default',
  onClick,
  ...props
}) {
  let variantStyle = 'bg-white border-slate-100 shadow-xs';

  if (variant === 'elevated') {
    variantStyle = 'bg-white border-slate-100/80 shadow-md shadow-slate-200/50';
  } else if (variant === 'tinted') {
    variantStyle = 'bg-gradient-to-br from-emerald-50/60 to-slate-50 border-emerald-100/60 shadow-xs';
  } else if (variant === 'flat') {
    variantStyle = 'bg-slate-50 border-slate-200/80 shadow-none';
  }

  const clickableStyle = onClick ? 'cursor-pointer hover:border-emerald-300 transition-all' : '';

  return (
    <div
      onClick={onClick}
      className={`rounded-3xl border p-5 ${variantStyle} ${clickableStyle} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

