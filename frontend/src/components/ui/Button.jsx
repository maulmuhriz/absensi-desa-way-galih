export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  loading = false,
  disabled = false,
  icon: Icon,
  className = '',
  onClick,
  type = 'button',
  ...props
}) {
  let baseStyle =
    'relative inline-flex items-center justify-center font-bold transition-all rounded-2xl active:scale-[0.98] cursor-pointer disabled:opacity-50 disabled:pointer-events-none disabled:active:scale-100 select-none';

  let variantStyle = '';
  switch (variant) {
    case 'primary':
      // Brand green solid button
      variantStyle =
        'bg-[#006338] hover:bg-[#004d2b] text-white shadow-md shadow-[#006338]/20 border border-transparent';
      break;
    case 'secondary':
      // Soft emerald tinted button
      variantStyle =
        'bg-emerald-50/80 hover:bg-emerald-100/70 text-slate-800 border border-emerald-200/80 shadow-xs';
      break;
    case 'outline':
      // Crisp outline
      variantStyle =
        'bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 shadow-2xs';
      break;
    case 'danger':
      variantStyle =
        'bg-rose-600 hover:bg-rose-700 text-white shadow-md shadow-rose-600/20';
      break;
    case 'ghost':
      variantStyle =
        'bg-transparent hover:bg-slate-100 text-slate-600 shadow-none border-transparent';
      break;
    default:
      variantStyle = 'bg-[#006338] text-white';
  }

  let sizeStyle = '';
  switch (size) {
    case 'sm':
      sizeStyle = 'text-xs py-2 px-3 gap-1.5';
      break;
    case 'lg':
      sizeStyle = 'text-sm py-4 px-5 gap-3';
      break;
    case 'md':
    default:
      sizeStyle = 'text-sm py-3 px-4 gap-2.5';
      break;
  }

  const widthStyle = fullWidth ? 'w-full' : '';

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className={`${baseStyle} ${variantStyle} ${sizeStyle} ${widthStyle} ${className}`}
      {...props}
    >
      {loading ? (
        <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin shrink-0"></span>
      ) : (
        Icon && <Icon className="w-4 h-4 shrink-0" />
      )}
      <span>{children}</span>
    </button>
  );
}

