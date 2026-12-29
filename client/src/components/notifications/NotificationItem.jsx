import { Link } from 'react-router-dom';
import {
  Bell,
  Briefcase,
  CalendarClock,
  Check,
  Megaphone,
  Ticket,
  Trash2,
} from 'lucide-react';
import { formatDateTime } from '../../utils/platformConstants';
import { cn } from '../../utils/cn';

const ICON_MAP = {
  'Event Registration': Ticket,
  'Registration Cancellation': Ticket,
  'Event Update': CalendarClock,
  'Event Cancellation': CalendarClock,
  'Event Reminder': CalendarClock,
  'New Opportunity': Briefcase,
  Announcement: Megaphone,
  'System Notice': Bell,
};

export function NotificationItem({
  notification,
  compact = false,
  onMarkRead,
  onDelete,
  onNavigate,
}) {
  const Icon = ICON_MAP[notification.type] || Bell;
  const isUnread = !notification.read;

  return (
    <article
      className={cn(
        'flex items-start gap-3 transition-colors',
        compact ? 'px-4 py-3' : 'rounded-2xl border p-4',
        isUnread
          ? compact
            ? 'bg-indigo-50/50 hover:bg-indigo-50/80'
            : 'border-indigo-200 bg-indigo-50/35 shadow-[var(--shadow-subtle)]'
          : compact
            ? 'bg-white hover:bg-slate-50'
            : 'border-slate-200/80 bg-white',
      )}
    >
      <span
        className={cn(
          'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
          isUnread ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-500',
        )}
      >
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className={cn('text-sm text-navy-900', isUnread ? 'font-bold' : 'font-semibold')}>
              {notification.title}
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{notification.message}</p>
          </div>
          {isUnread && (
            <span
              aria-label="Unread"
              className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-indigo-600"
            />
          )}
        </div>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
          <span>
            {notification.type} · {formatDateTime(notification.createdAt)}
          </span>
          <div className="flex items-center gap-2">
            {notification.actionUrl && notification.actionUrl.startsWith('/') && (
              <Link
                to={notification.actionUrl}
                onClick={() => {
                  if (isUnread && onMarkRead) onMarkRead(notification.id);
                  if (onNavigate) onNavigate();
                }}
                className="font-semibold text-indigo-700 hover:underline"
              >
                View
              </Link>
            )}
            {isUnread && onMarkRead && (
              <button
                type="button"
                onClick={() => onMarkRead(notification.id)}
                className="inline-flex cursor-pointer items-center gap-1 font-semibold text-slate-600 hover:text-indigo-700"
              >
                <Check className="h-3 w-3" aria-hidden="true" />
                Read
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                aria-label={`Delete notification ${notification.title}`}
                onClick={() => onDelete(notification.id)}
                className="cursor-pointer rounded p-0.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
