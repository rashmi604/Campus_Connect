import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Compass,
  MapPin,
  Search,
  Ticket,
} from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { LoadingState } from '../../components/common/LoadingState';
import { Button } from '../../components/common/Button';
import {
  AttendanceStatusBadge,
  RegistrationStatusBadge,
} from '../../components/events/EventStatusBadge';
import {
  cancelRegistrationRequest,
  listMyRegistrationsRequest,
} from '../../services/eventService';
import { formatEventDateTime } from '../../utils/eventConstants';
import { cn } from '../../utils/cn';

const TABS = [
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'past', label: 'Past' },
  { key: 'cancelled', label: 'Cancelled' },
];

export function MyEventsPage() {
  const [tab, setTab] = useState('upcoming');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [registrations, setRegistrations] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [busyEventId, setBusyEventId] = useState('');

  const loadRegistrations = useCallback(async (signal) => {
    setIsLoading(true);
    setError('');
    try {
      const data = await listMyRegistrationsRequest(
        { tab, page, limit: 10, ...(search.trim() ? { search: search.trim() } : {}) },
        signal,
      );
      if (signal?.aborted) return;
      setRegistrations(data.registrations || []);
      setPagination(data.pagination || { total: 0, page: 1, totalPages: 1 });
    } catch (err) {
      if (err.code === 'CANCELLED' || signal?.aborted) return;
      setError(err.message || 'Unable to load your registered events.');
    } finally {
      if (!signal?.aborted) setIsLoading(false);
    }
  }, [tab, page, search]);

  useEffect(() => {
    const controller = new AbortController();
    loadRegistrations(controller.signal);
    return () => controller.abort();
  }, [loadRegistrations]);

  const handleCancel = async (eventId, title) => {
    setBusyEventId(eventId);
    setFeedback('');
    setError('');
    try {
      await cancelRegistrationRequest(eventId);
      setFeedback(`Cancelled registration for "${title}".`);
      await loadRegistrations();
    } catch (err) {
      setError(err.message || 'Unable to cancel registration.');
    } finally {
      setBusyEventId('');
    }
  };

  return (
    <DashboardLayout
      title="My Events"
      subtitle="View confirmed event tickets, attendance status, and past registrations"
    >
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[var(--shadow-subtle)] sm:flex-row sm:items-center sm:justify-between">
        <div role="tablist" aria-label="Registration tabs" className="flex gap-1.5">
          {TABS.map((item) => (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={tab === item.key}
              onClick={() => {
                setTab(item.key);
                setPage(1);
              }}
              className={cn(
                'cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold transition-colors',
                tab === item.key
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="relative sm:w-64">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search my registered events"
            placeholder="Search events or reg. #"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-xl border border-slate-200 py-2 pr-3 pl-9 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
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
        <LoadingState label="Loading your registrations..." />
      ) : registrations.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <h2 className="text-base font-bold text-navy-900">No {tab} registrations</h2>
          <p className="mt-1 text-xs text-slate-500">
            Explore published campus events and register to get your digital QR ticket.
          </p>
          <div className="mt-4">
            <Button to="/events" size="sm" iconLeft={Compass}>
              Explore Events
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {registrations.map((reg) => {
            const ev = reg.event;
            const canCancel =
              reg.registrationStatus === 'Confirmed' &&
              reg.attendanceStatus !== 'Checked In' &&
              ev &&
              new Date(ev.startDate) > new Date() &&
              ev.status !== 'Completed';

            return (
              <article
                key={reg.id}
                className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[var(--shadow-subtle)] lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/events/${ev?.slug}`}
                      className="truncate text-base font-bold text-navy-900 hover:text-indigo-700"
                    >
                      {ev?.title}
                    </Link>
                    <RegistrationStatusBadge status={reg.registrationStatus} />
                    {reg.registrationStatus === 'Confirmed' && (
                      <AttendanceStatusBadge status={reg.attendanceStatus} />
                    )}
                  </div>

                  <p className="font-[var(--font-mono)] text-xs text-indigo-700">
                    {reg.registrationNumber}
                  </p>

                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      <span>{formatEventDateTime(ev?.startDate)}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      <span>{ev?.venue || ev?.eventMode}</span>
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {reg.registrationStatus === 'Confirmed' && (
                    <Button
                      to={`/my-events/${reg.id}/ticket`}
                      size="sm"
                      iconLeft={Ticket}
                    >
                      View Ticket
                    </Button>
                  )}

                  {canCancel && (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={busyEventId === ev.id}
                      onClick={() => handleCancel(ev.id, ev.title)}
                      className="border-rose-200 text-rose-700 hover:bg-rose-50"
                    >
                      {busyEventId === ev.id ? 'Cancelling...' : 'Cancel'}
                    </Button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between pt-2 text-xs text-slate-600">
          <span>
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={pagination.page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Previous
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
