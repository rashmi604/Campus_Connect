import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCheck, RefreshCw } from 'lucide-react';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { Button } from '../components/common/Button';
import { LoadingState } from '../components/common/LoadingState';
import { Pagination } from '../components/common/Pagination';
import { NotificationItem } from '../components/notifications/NotificationItem';
import { NotificationEmptyState } from '../components/notifications/NotificationEmptyState';
import { notificationService } from '../services/notificationService';
import { NOTIFICATION_TYPES } from '../utils/platformConstants';

export function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const [unreadOnly, setUnreadOnly] = useState(false);
  const [type, setType] = useState('');
  const [page, setPage] = useState(1);

  const loadNotifications = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await notificationService.list({
        unreadOnly: unreadOnly ? 'true' : undefined,
        type: type || undefined,
        page,
        limit: 12,
      });
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount ?? 0);
      setPagination(data.pagination || { page: 1, total: 0, totalPages: 1 });
    } catch (err) {
      setError(err?.message || 'Unable to load notifications.');
    } finally {
      setIsLoading(false);
    }
  }, [unreadOnly, type, page]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkRead = async (id) => {
    try {
      await notificationService.markAsRead(id);
      setNotifications((prev) =>
        prev.map((item) => (item.id === id ? { ...item, read: true } : item)),
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (err) {
      setError(err?.message || 'Failed to mark notification as read.');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllAsRead();
      setNotifications((prev) => prev.map((item) => ({ ...item, read: true })));
      setUnreadCount(0);
    } catch (err) {
      setError(err?.message || 'Failed to mark all as read.');
    }
  };

  const handleDelete = async (id) => {
    try {
      const target = notifications.find((item) => item.id === id);
      await notificationService.remove(id);
      setNotifications((prev) => prev.filter((item) => item.id !== id));
      if (target && !target.read) {
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
    } catch (err) {
      setError(err?.message || 'Failed to delete notification.');
    }
  };

  return (
    <DashboardLayout
      title="Notification Center"
      subtitle={`${unreadCount} unread alert${unreadCount === 1 ? '' : 's'} across your account`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[var(--shadow-subtle)]">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setUnreadOnly(false);
              setPage(1);
            }}
            className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold ${
              !unreadOnly ? 'bg-navy-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All
          </button>
          <button
            type="button"
            onClick={() => {
              setUnreadOnly(true);
              setPage(1);
            }}
            className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold ${
              unreadOnly ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Unread ({unreadCount})
          </button>
          <select
            aria-label="Filter notifications by type"
            value={type}
            onChange={(e) => {
              setType(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700"
          >
            <option value="">All Types</option>
            {NOTIFICATION_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>

        <Button
          size="sm"
          variant="secondary"
          disabled={unreadCount === 0}
          iconLeft={CheckCheck}
          onClick={handleMarkAllRead}
        >
          Mark All Read
        </Button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900"
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-rose-600" aria-hidden="true" />
            {error}
          </span>
          <Button size="sm" variant="secondary" iconLeft={RefreshCw} onClick={loadNotifications}>
            Retry
          </Button>
        </div>
      )}

      {isLoading ? (
        <LoadingState label="Loading notifications..." />
      ) : notifications.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white">
          <NotificationEmptyState
            title={unreadOnly ? 'No unread notifications' : 'No notifications yet'}
          />
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((item) => (
            <NotificationItem
              key={item.id}
              notification={item}
              onMarkRead={handleMarkRead}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      <Pagination page={pagination.page} totalPages={pagination.totalPages} onPageChange={setPage} />
    </DashboardLayout>
  );
}
