import { cn } from '../../utils/cn';

const TONE_CLASSES = {
  neutral: 'bg-slate-100 text-slate-700 ring-slate-200/80',
  brand: 'bg-indigo-50 text-indigo-700 ring-indigo-200/80',
  violet: 'bg-violet-50 text-violet-700 ring-violet-200/80',
  success: 'bg-emerald-50 text-emerald-700 ring-emerald-200/80',
  warning: 'bg-amber-50 text-amber-800 ring-amber-200/80',
  danger: 'bg-rose-50 text-rose-700 ring-rose-200/80',
  dark: 'bg-white/10 text-indigo-100 ring-white/15',
};

export function Badge({
  children,
  tone = 'brand',
  icon: Icon = null,
  className = '',
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset',
        TONE_CLASSES[tone] || TONE_CLASSES.brand,
        className,
      )}
    >
      {Icon && <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
      {children}
    </span>
  );
}
