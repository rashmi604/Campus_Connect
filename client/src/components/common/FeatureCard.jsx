import { motion } from 'framer-motion';
import { cn } from '../../utils/cn';

const ACCENT_STYLES = {
  indigo: 'bg-indigo-50 text-indigo-700 ring-indigo-100',
  violet: 'bg-violet-50 text-violet-700 ring-violet-100',
  slate: 'bg-slate-100 text-slate-800 ring-slate-200/80',
};

export function FeatureCard({
  icon: Icon,
  title,
  description,
  tag = '',
  accent = 'indigo',
  index = 0,
  className = '',
}) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.45, delay: index * 0.06, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        'group relative flex h-full flex-col rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[var(--shadow-card)] transition-all duration-300 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-[var(--shadow-card-hover)] sm:p-7',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div
          className={cn(
            'flex h-11 w-11 items-center justify-center rounded-xl ring-1 ring-inset transition-transform duration-300 group-hover:scale-105',
            ACCENT_STYLES[accent] || ACCENT_STYLES.indigo,
          )}
        >
          {Icon && <Icon className="h-5 w-5" aria-hidden="true" />}
        </div>
        {tag && (
          <span className="rounded-full bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-500 ring-1 ring-inset ring-slate-200/80">
            {tag}
          </span>
        )}
      </div>

      <h3 className="mt-5 text-lg font-bold tracking-[-0.02em] text-navy-900">
        {title}
      </h3>
      <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
        {description}
      </p>

      <div
        className="mt-6 h-px w-full bg-gradient-to-r from-indigo-100 via-violet-100/70 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        aria-hidden="true"
      />
    </motion.article>
  );
}
