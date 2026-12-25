import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Ban,
  CalendarPlus,
  CheckCircle2,
  EyeOff,
  Pencil,
  QrCode,
  Search,
  Send,
  Trash2,
  Users,
} from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { EventStatusBadge } from '../../components/events/EventStatusBadge';
import { LoadingState } from '../../components/common/LoadingState';
import { Pagination } from '../../components/common/Pagination';
import { Button } from '../../components/common/Button';
import {
  cancelEventRequest,
  deleteEventRequest,
  listOrganizerEventsRequest,
  publishEventRequest,
  unpublishEventRequest,
} from '../../services/eventService';
import {
  EVENT_CATEGORIES,
  EVENT_STATUSES,
  formatEventDate,
} from '../../utils/eventConstants';

export function OrganizerEventsPage() {
  const [events, setEvents] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [filters, setFilters] = useState({ search: '', status: '', category: '', sort: 'recent', page: 1 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [busyId, setBusyId] = useState('');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const fetchEvents = useCallback(async (signal) => {
    setIsLoading(true);
    setError('');
    try {
      const params = {
        page: filters.page,
        limit: 10,
        sort: filters.sort,
        ...(filters.search.trim() ? { search: filters.search.trim() } : {}),
        ...(filters.status ? { status: filters.status } : {}),
        ...(filters.category ? { category: filters.category } : {}),
      };
      const data = await listOrganizerEventsRequest(params, signal);
      if (signal?.aborted) return;
      setEvents(data.events || []);
      setPagination(data.pagination || { total: 0, page: 1, totalPages: 1 });
    } catch (err) {
      if (err.code === 'CANCELLED' || signal?.aborted) return;
      setError(err.message || 'Unable to load your events.');
    } finally {
      if (!signal?.aborted) setIsLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    const controller = new AbortController();
    fetchEvents(controller.signal);
    return () => controller.abort();
  }, [fetchEvents]);

  const runAction = async (eventId, actionFn, successMessage) => {
    setBusyId(eventId);
    setFeedback('');
    setError('');
    try {
      await actionFn();
      setFeedback(successMessage);
      await fetchEvents();
    } catch (err) {
      setError(err.message || 'Action failed. Please try again.');
    } finally {
      setBusyId('');
    }
  };

  return (
    <DashboardLayout
      title="My Events"
      subtitle="Search, publish, edit, cancel, and run attendance across your events"
    >
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[var(--shadow-subtle)] lg:flex-row lg:items-center lg:justify-between">
        <div className="grid flex-1 gap-3 sm:grid-cols-3">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              type="search"
              aria-label="Search organizer events"
              placeholder="Search title, venue, tag..."
              value={filters.search}
              onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value, page: 1 }))}
              className="w-full rounded-xl border border-slate-200 py-2 pr-3 pl-9 text-sm text-navy-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <select
            aria-label="Filter by status"
            value={filters.status}
            onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value, page: 1 }))}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-navy-900 focus:border-indigo-500 focus:outline-none"
          >
            <option value="">All Statuses</option>
            {EVENT_STATUSES.map((status) => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>

          <select
            aria-label="Filter by category"
            value={filters.category}
            onChange={(e) => setFilters((prev) => ({ ...prev, category: e.target.value, page: 1 }))}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-navy-900 focus:border-indigo-500 focus:outline-none"
          >
            <option value="">All Categories</option>
            {EVENT_CATEGORIES.map((category) => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
        </div>

        <Button to="/organizer/events/create" size="sm" iconLeft={CalendarPlus}>
          Create Event
        </Button>
      </div>

      {feedback && (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}

      {error && (
        <div role="alert" className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {isLoading ? (
        <LoadingState label="Loading your events..." />
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <h2 className="text-base font-bold text-navy-900">No matching events</h2>
          <p className="mt-1 text-xs text-slate-500">
            Adjust your filters or create a new event draft.
          </p>
          <div className="mt-4">
            <Button to="/organizer/events/create" size="sm" iconLeft={CalendarPlus}>
              Create Event
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {events.map((ev) => {
            const isBusy = busyId === ev.id;
            return (
              <article
                key={ev.id}
                className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[var(--shadow-subtle)] lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate text-base font-bold text-navy-900">{ev.title}</h2>
                    <EventStatusBadge status={ev.status} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {ev.category} · {ev.eventMode} · Starts {formatEventDate(ev.startDate)} ·{' '}
                    <span className="font-semibold text-navy-900">
                      {ev.registeredCount}/{ev.capacity}
                    </span>{' '}
                    seats filled
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={`/organizer/events/${ev.id}/edit`}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </Link>

                  <Link
                    to={`/organizer/events/${ev.id}/attendees`}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Users className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Attendees</span>
                  </Link>

                  <Link
                    to={`/organizer/events/${ev.id}/attendance`}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-indigo-50 px-3 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                  >
                    <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Scanner</span>
                  </Link>

                  {ev.status === 'Draft' && (
                    <>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          runAction(ev.id, () => publishEventRequest(ev.id), `"${ev.title}" published.`)
                        }
                        className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        <Send className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Publish</span>
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setDeleteTarget(ev)}
                        className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-rose-200 px-3 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Delete</span>
                      </button>
                    </>
                  )}

                  {ev.status === 'Published' && (
                    <>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          runAction(ev.id, () => unpublishEventRequest(ev.id), `"${ev.title}" moved to Draft.`)
                        }
                        className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                      >
                        <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Unpublish</span>
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setCancelTarget(ev);
                          setCancelReason('');
                        }}
                        className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-rose-200 px-3 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                      >
                        <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Cancel</span>
                      </button>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Pagination
        page={pagination.page}
        totalPages={pagination.totalPages}
        total={pagination.total}
        itemLabel="events"
        onPageChange={(nextPage) => setFilters((prev) => ({ ...prev, page: nextPage }))}
      />

      {cancelTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-event-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]"
          onKeyDown={(e) => {
            if (e.key === 'Escape') setCancelTarget(null);
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <h2 id="cancel-event-title" className="text-lg font-bold text-navy-900">
              Cancel &ldquo;{cancelTarget.title}&rdquo;?
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              New registrations will be blocked immediately while all historical registration
              records remain preserved.
            </p>
            <div className="mt-4 space-y-1.5">
              <label htmlFor="cancel-reason-input" className="block text-xs font-medium text-slate-700">
                Cancellation reason (optional)
              </label>
              <textarea
                id="cancel-reason-input"
                rows={3}
                maxLength={500}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="e.g. Rescheduled due to exam timetable clash"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-navy-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => setCancelTarget(null)}>
                Keep Event
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="border-rose-200 bg-rose-600 text-white hover:bg-rose-700"
                disabled={busyId === cancelTarget.id}
                onClick={async () => {
                  const target = cancelTarget;
                  const reason = cancelReason.trim();
                  setCancelTarget(null);
                  await runAction(
                    target.id,
                    () => cancelEventRequest(target.id, reason),
                    `"${target.title}" cancelled.`,
                  );
                }}
              >
                Confirm Cancel
              </Button>
            </div>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-draft-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]"
          onKeyDown={(e) => {
            if (e.key === 'Escape') setDeleteTarget(null);
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <h2 id="delete-draft-title" className="text-lg font-bold text-navy-900">
              Delete draft &ldquo;{deleteTarget.title}&rdquo;?
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              This permanently removes the draft event. Only drafts without registrations can be
              deleted.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => setDeleteTarget(null)}>
                Keep Draft
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="border-rose-200 bg-rose-600 text-white hover:bg-rose-700"
                disabled={busyId === deleteTarget.id}
                onClick={async () => {
                  const target = deleteTarget;
                  setDeleteTarget(null);
                  await runAction(
                    target.id,
                    () => deleteEventRequest(target.id),
                    `Draft "${target.title}" deleted.`,
                  );
                }}
              >
                Delete Draft
              </Button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
