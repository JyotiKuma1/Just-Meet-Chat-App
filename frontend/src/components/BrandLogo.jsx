const SIZES = {
  sm: { img: 'w-7 h-7', text: 'text-base' },
  md: { img: 'w-8 h-8', text: 'text-lg' },
  lg: { img: 'w-12 h-12', text: 'text-2xl' },
};

const BrandLogo = ({ size = 'md', showText = true, dark = false, className = '' }) => {
  const dims = SIZES[size] || SIZES.md;

  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
      <img
        src="/logo.svg"
        alt="Just Meet logo"
        className={`${dims.img} rounded-xl shadow-sm shrink-0`}
      />
      {showText && (
        <span
          className={`font-bold tracking-tight ${dims.text} ${
            dark ? 'text-white' : 'text-slate-900'
          }`}
        >
          Just Meet
        </span>
      )}
    </div>
  );
};

export default BrandLogo;
