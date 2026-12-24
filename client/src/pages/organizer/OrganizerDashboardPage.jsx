import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  CalendarPlus,
  FileEdit,
  QrCode,
  RefreshCw,
  Users,
} from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { EventStatusBadge } from '../../components/events/EventStatusBadge';
import { LoadingState } from '../../components/common/LoadingState';
import { Button } from '../../components/common/Button';
import { useAuth } from '../../hooks/useAuth';
import { getOrganizerDashboardRequest } from '../../services/eventService';
import { formatEventDate } from '../../utils/eventConstants';

export function OrganizerDashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const loadStats = useCallback(async (signal) => {
    setIsLoading(true);
    setError('');
    try {
      const response = await getOrganizerDashboardRequest(signal);
      if (signal?.aborted) return;
      setData(response);
    } catch (err) {
      if (err.code === 'CANCELLED' || signal?.aborted) return;
      setError(err.message || 'Unable to load organizer dashboard.');
    } finally {
      if (!signal?.aborted) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadStats(controller.signal);
    return () => controller.abort();
  }, [loadStats]);

  const stats = data?.stats;
  const recentEvents = data?.recentEvents || [];

  const metricCards = [
    { label: 'Total Events', value: stats?.totalEvents ?? 0, icon: CalendarDays, accent: 'bg-indigo-50 text-indigo-700' },
    { label: 'Published', value: stats?.publishedEvents ?? 0, icon: CalendarCheck, accent: 'bg-emerald-50 text-emerald-700' },
    { label: 'Drafts', value: stats?.draftEvents ?? 0, icon: FileEdit, accent: 'bg-slate-100 text-slate-700' },
    { label: 'Upcoming', value: stats?.upcomingEvents ?? 0, icon: CalendarClock, accent: 'bg-violet-50 text-violet-700' },
    { label: 'Registrations', value: stats?.totalRegistrations ?? 0, icon: Users, accent: 'bg-indigo-50 text-indigo-700' },
    { label: 'Attendance Rate', value: `${stats?.attendancePercentage ?? 0}%`, helper: `${stats?.checkedInCount ?? 0} checked in`, icon: QrCode, accent: 'bg-emerald-50 text-emerald-700' },
  ];

  return (
    <DashboardLayout
      title="Organizer Dashboard"
      subtitle="Create campus events, track registrations, and run QR attendance"
    >
      {isLoading ? (
        <LoadingState label="Loading organizer statistics..." />
      ) : error ? (
        <div
          role="alert"
          className="flex flex-col items-start gap-4 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-900 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-bold">Could not load organizer dashboard</h2>
              <p className="mt-1 text-xs text-rose-800">{error}</p>
            </div>
          </div>
          <Button variant="secondary" size="sm" iconLeft={RefreshCw} onClick={() => loadStats()}>
            Retry
          </Button>
        </div>
      ) : (
        <>
          <section className="surface-gradient-brand relative overflow-hidden rounded-3xl px-6 py-8 text-white shadow-[0_24px_60px_-28px_rgba(30,27,75,0.55)] sm:px-9">
            <div className="bg-grid-dark mask-radial-fade pointer-events-none absolute inset-0" aria-hidden="true" />
            <div className="relative z-10 flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-xs font-semibold tracking-wider text-indigo-200 uppercase">
                  Organizer Hub
                </p>
                <h2 className="mt-2 text-2xl font-bold tracking-[-0.03em] sm:text-3xl">
                  Welcome back, {user?.fullName || 'Organizer'}!
                </h2>
                <p className="mt-2 max-w-xl text-sm text-indigo-100/85">
                  All event counts, registrations, and check-in statistics below are computed live
                  from MongoDB.
                </p>
              </div>
              <Button to="/organizer/events/create" variant="inverse" iconLeft={CalendarPlus}>
                Create Event
              </Button>
            </div>
          </section>

          <section aria-label="Organizer metrics" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {metricCards.map((item) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.label}
                  className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[var(--shadow-subtle)]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-medium text-slate-500">{item.label}</p>
                    <span className={`inline-flex h-8 w-8 items-center justify-center rounded-lg ${item.accent}`}>
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>
                  <p className="mt-3 font-[var(--font-display)] text-2xl font-bold tracking-[-0.03em] text-navy-900">
                    {item.value}
                  </p>
                  {item.helper && <p className="mt-1 text-[11px] text-slate-400">{item.helper}</p>}
                </article>
              );
            })}
          </section>

          <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[var(--shadow-card)]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-base font-bold text-navy-900">Recent Events</h2>
                <p className="text-xs text-slate-500">Quick access to management and QR check-in</p>
              </div>
              <Button to="/organizer/events" variant="secondary" size="sm" iconRight={ArrowRight}>
                Manage All Events
              </Button>
            </div>

            {recentEvents.length === 0 ? (
              <div className="py-10 text-center">
                <p className="text-sm font-semibold text-navy-900">No events created yet</p>
                <p className="mt-1 text-xs text-slate-500">
                  Create your first campus event draft to start collecting student registrations.
                </p>
                <div className="mt-4">
                  <Button to="/organizer/events/create" size="sm" iconLeft={CalendarPlus}>
                    Create First Event
                  </Button>
                </div>
              </div>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-xs font-semibold text-slate-500">
                      <th className="pb-3 pr-4">Event</th>
                      <th className="pb-3 pr-4">Status</th>
                      <th className="pb-3 pr-4">Date</th>
                      <th className="pb-3 pr-4">Seats</th>
                      <th className="pb-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {recentEvents.map((ev) => (
                      <tr key={ev.id} className="hover:bg-slate-50/70">
                        <td className="py-3.5 pr-4">
                          <p className="font-semibold text-navy-900">{ev.title}</p>
                          <p className="text-xs text-slate-500">{ev.category} · {ev.eventMode}</p>
                        </td>
                        <td className="py-3.5 pr-4">
                          <EventStatusBadge status={ev.status} />
                        </td>
                        <td className="py-3.5 pr-4 text-xs text-slate-600">
                          {formatEventDate(ev.startDate)}
                        </td>
                        <td className="py-3.5 pr-4 text-xs font-medium text-navy-900">
                          {ev.registeredCount} / {ev.capacity}
                        </td>
                        <td className="py-3.5 text-right">
                          <div className="inline-flex gap-2">
                            <Link
                              to={`/organizer/events/${ev.id}/edit`}
                              className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                            >
                              Edit
                            </Link>
                            <Link
                              to={`/organizer/events/${ev.id}/attendance`}
                              className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                            >
                              Check-In
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </DashboardLayout>
  );
}
