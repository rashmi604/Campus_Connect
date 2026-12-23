import { Link } from 'react-router-dom';
import { cn } from '../../utils/cn';

const VARIANT_CLASSES = {
  primary:
    'bg-gradient-to-r from-indigo-900 via-indigo-600 to-violet-600 text-white shadow-[0_10px_26px_-10px_rgba(79,70,229,0.55)] hover:brightness-110 active:scale-[0.985]',
  secondary:
    'bg-white text-slate-900 ring-1 ring-inset ring-slate-200 shadow-xs hover:bg-slate-50 hover:ring-slate-300 active:scale-[0.985]',
  outline:
    'bg-transparent text-indigo-700 ring-1 ring-inset ring-indigo-200 hover:bg-indigo-50 hover:ring-indigo-300 active:scale-[0.985]',
  ghost:
    'bg-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900 active:scale-[0.985]',
  inverse:
    'bg-white text-indigo-950 shadow-sm hover:bg-indigo-50 active:scale-[0.985]',
  inverseOutline:
    'bg-white/5 text-white ring-1 ring-inset ring-white/20 hover:bg-white/10 hover:ring-white/35 active:scale-[0.985]',
};

const SIZE_CLASSES = {
  sm: 'h-9 px-3.5 text-sm rounded-lg gap-1.5',
  md: 'h-11 px-5 text-sm rounded-xl gap-2',
  lg: 'h-12 px-6 text-[0.95rem] rounded-xl gap-2',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  to = null,
  href = null,
  external = false,
  iconLeft: IconLeft = null,
  iconRight: IconRight = null,
  className = '',
  type = 'button',
  ...props
}) {
  const classes = cn(
    'inline-flex items-center justify-center font-semibold tracking-[-0.01em] whitespace-nowrap transition-all duration-200 cursor-pointer disabled:pointer-events-none disabled:opacity-50',
    VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary,
    SIZE_CLASSES[size] || SIZE_CLASSES.md,
    className,
  );

  const content = (
    <>
      {IconLeft && <IconLeft className="h-4 w-4 shrink-0" aria-hidden="true" />}
      <span>{children}</span>
      {IconRight && <IconRight className="h-4 w-4 shrink-0" aria-hidden="true" />}
    </>
  );

  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {content}
      </Link>
    );
  }

  if (href) {
    return (
      <a
        href={href}
        className={classes}
        {...(external ? { target: '_blank', rel: 'noreferrer noopener' } : {})}
        {...props}
      >
        {content}
      </a>
    );
  }

  return (
    <button type={type} className={classes} {...props}>
      {content}
    </button>
  );
}
