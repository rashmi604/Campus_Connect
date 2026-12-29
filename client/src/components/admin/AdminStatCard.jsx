export function AdminStatCard({
  label,
  value,
  helper = '',
  icon: Icon,
  tone = 'indigo',
}) {
  const toneClasses = {
    indigo: 'bg-indigo-50 text-indigo-700',
    violet: 'bg-violet-50 text-violet-700',
    emerald: 'bg-emerald-50 text-emerald-700',
    amber: 'bg-amber-50 text-amber-700',
    rose: 'bg-rose-50 text-rose-700',
  };

  return (
    <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[var(--shadow-subtle)]">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-slate-500">{label}</p>
        {Icon && (
          <span
            className={`inline-flex h-8 w-8 items-center justify-center rounded-lg ${toneClasses[tone] || toneClasses.indigo}`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
          </span>
        )}
      </div>
      <p className="mt-3 font-[var(--font-display)] text-2xl font-bold tracking-[-0.03em] text-navy-900">
        {value}
      </p>
      {helper && <p className="mt-1 text-[11px] text-slate-400">{helper}</p>}
    </article>
  );
}
