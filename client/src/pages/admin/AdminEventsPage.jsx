import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Download, Search } from 'lucide-react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { ConfirmationModal } from '../../components/admin/ConfirmationModal';
import { Button } from '../../components/common/Button';
import { LoadingState } from '../../components/common/LoadingState';
import { Pagination } from '../../components/common/Pagination';
import { EventStatusBadge } from '../../components/events/EventStatusBadge';
import { adminService } from '../../services/adminService';
import { EVENT_CATEGORIES, EVENT_STATUSES } from '../../utils/eventConstants';
import { formatShortDate } from '../../utils/platformConstants';

export function AdminEventsPage() {
  const [events, setEvents] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  const [searchInput, setSearchInput] = useState('');
  const [filters, setFilters] = useState({ search: '', category: '', status: '', page: 1 });

  const loadEvents = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await adminService.listEvents({ ...filters, limit: 15 });
      setEvents(data.events || []);
      setPagination(data.pagination || { page: 1, total: 0, totalPages: 1 });
    } catch (err) {
      setError(err?.message || 'Unable to load events.');
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((prev) =>
        prev.search === searchInput.trim() ? prev : { ...prev, search: searchInput.trim(), page: 1 },
      );
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const handleCancel = async (reason) => {
    if (!cancelTarget) return;
    setIsSaving(true);
    setError('');
    try {
      await adminService.cancelEvent(cancelTarget.id, reason);
      setFeedback(`Cancelled "${cancelTarget.title}" and notified confirmed registrants.`);
      setCancelTarget(null);
      await loadEvents();
    } catch (err) {
      setError(err?.message || 'Failed to cancel event.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AdminLayout
      title="Event Moderation"
      subtitle="Oversee campus events and enforce policy safely"
      actions={
        <Button
          size="sm"
          variant="secondary"
          iconLeft={Download}
          onClick={() => adminService.exportCsv('events')}
        >
          Export CSV
        </Button>
      }
    >
      <div className="grid gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 sm:grid-cols-12">
        <div className="relative sm:col-span-6">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search events..."
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/60 pr-3 pl-9 text-sm"
          />
        </div>
        <select
          aria-label="Filter events by category"
          value={filters.category}
          onChange={(e) => setFilters((prev) => ({ ...prev, category: e.target.value, page: 1 }))}
          className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm sm:col-span-3"
        >
          <option value="">All Categories</option>
          {EVENT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select
          aria-label="Filter events by status"
          value={filters.status}
          onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value, page: 1 }))}
          className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm sm:col-span-3"
        >
          <option value="">All Statuses</option>
          {EVENT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {feedback && (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          {feedback}
        </div>
      )}
      {error && (
        <div role="alert" className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          {error}
        </div>
      )}

      {isLoading ? (
        <LoadingState label="Loading events..." />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[var(--shadow-subtle)]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3">Event</th>
                  <th className="px-4 py-3">Organizer</th>
                  <th className="px-4 py-3">Start Date</th>
                  <th className="px-4 py-3">Seats</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {events.map((ev) => (
                  <tr key={ev.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-navy-900">{ev.title}</p>
                      <p className="text-xs text-slate-500">{ev.category} · {ev.eventMode}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      {ev.organizer?.fullName || '—'}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      {formatShortDate(ev.startDate)}
                    </td>
                    <td className="px-4 py-3.5 text-xs font-semibold text-navy-900">
                      {ev.registeredCount} / {ev.capacity}
                    </td>
                    <td className="px-4 py-3.5">
                      <EventStatusBadge status={ev.status} />
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      {ev.status === 'Published' || ev.status === 'Draft' ? (
                        <button
                          type="button"
                          onClick={() => setCancelTarget(ev)}
                          className="cursor-pointer rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                        >
                          Cancel Event
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Pagination
        page={pagination.page}
        totalPages={pagination.totalPages}
        onPageChange={(page) => setFilters((prev) => ({ ...prev, page }))}
      />

      <ConfirmationModal
        open={Boolean(cancelTarget)}
        title="Cancel Event via Moderation?"
        description={`All confirmed registrants for "${cancelTarget?.title}" will receive a cancellation notification and historical records will be preserved.`}
        confirmLabel="Cancel Event"
        confirmVariant="danger"
        requireReason
        isLoading={isSaving}
        onConfirm={handleCancel}
        onClose={() => setCancelTarget(null)}
      />
    </AdminLayout>
  );
}
