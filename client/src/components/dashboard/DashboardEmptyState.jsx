import { Sparkles } from 'lucide-react';
import { cn } from '../../utils/cn';

export function DashboardEmptyState({
  icon: Icon = Sparkles,
  title,
  description,
  badge = '',
  className = '',
}) {
  return (
    <div
      className={cn(
        'flex flex-col rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-5',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-indigo-600 ring-1 ring-slate-200/90">
          {Icon && <Icon className="h-4 w-4" aria-hidden="true" />}
        </div>
        {badge && (
          <span className="rounded-full bg-slate-200/70 px-2.5 py-0.5 text-[10px] font-semibold text-slate-600">
            {badge}
          </span>
        )}
      </div>
      <h3 className="mt-3.5 text-sm font-bold text-navy-900">{title}</h3>
      <p className="mt-1 text-xs leading-relaxed text-slate-500">{description}</p>
    </div>
  );
}
