import { Loader2 } from 'lucide-react';
import { cn } from '../../utils/cn';

export function LoadingState({
  label = 'Loading...',
  description = '',
  compact = false,
  className = '',
}) {
  if (compact) {
    return (
      <span
        role="status"
        aria-live="polite"
        className={cn('inline-flex items-center gap-2 text-sm text-slate-600', className)}
      >
        <Loader2 className="h-4 w-4 animate-spin text-indigo-600" aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'flex flex-col items-center justify-center rounded-2xl border border-slate-200/80 bg-slate-50/70 px-6 py-10 text-center',
        className,
      )}
    >
      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white shadow-xs ring-1 ring-slate-200">
        <Loader2 className="h-5 w-5 animate-spin text-indigo-600" aria-hidden="true" />
      </div>
      <p className="mt-4 text-sm font-semibold text-navy-900">{label}</p>
      {description && <p className="mt-1 text-xs text-slate-500">{description}</p>}
    </div>
  );
}
