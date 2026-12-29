import { Link } from 'react-router-dom';
import { CheckCheck } from 'lucide-react';
import { NotificationItem } from './NotificationItem';
import { NotificationEmptyState } from './NotificationEmptyState';

export function NotificationDropdown({
  notifications = [],
  unreadCount = 0,
  isLoading = false,
  onMarkRead,
  onMarkAllRead,
  onClose,
}) {
  return (
    <div
      role="dialog"
      aria-label="Recent notifications"
      className="absolute top-12 right-0 z-50 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:w-96"
    >
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
        <div>
          <h2 className="text-sm font-bold text-navy-900">Notifications</h2>
          <p className="text-[11px] text-slate-500">
            {unreadCount > 0 ? `${unreadCount} unread` : 'No unread alerts'}
          </p>
        </div>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={onMarkAllRead}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-50"
          >
            <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Mark all read
          </button>
        )}
      </div>

      <div className="max-h-96 divide-y divide-slate-100 overflow-y-auto">
        {isLoading ? (
          <div className="space-y-2 p-4">
            {[1, 2, 3].map((idx) => (
              <div key={idx} className="h-14 animate-pulse rounded-xl bg-slate-100" />
            ))}
          </div>
        ) : notifications.length === 0 ? (
          <NotificationEmptyState />
        ) : (
          notifications.map((item) => (
            <NotificationItem
              key={item.id}
              notification={item}
              compact
              onMarkRead={onMarkRead}
              onNavigate={onClose}
            />
          ))
        )}
      </div>

      <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-2.5 text-center">
        <Link
          to="/notifications"
          onClick={onClose}
          className="text-xs font-semibold text-indigo-700 hover:text-indigo-900"
        >
          View all notifications
        </Link>
      </div>
    </div>
  );
}
