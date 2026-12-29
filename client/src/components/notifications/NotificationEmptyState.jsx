import { BellOff } from 'lucide-react';

export function NotificationEmptyState({
  title = 'All caught up',
  description = 'New event reminders, registration updates, and announcements will appear here.',
}) {
  return (
    <div className="px-6 py-10 text-center">
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
        <BellOff className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="mt-3 text-sm font-bold text-navy-900">{title}</h3>
      <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-slate-500">{description}</p>
    </div>
  );
}
