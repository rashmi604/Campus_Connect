import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CalendarX2, Compass, RefreshCw, Search } from 'lucide-react';
import { Container } from '../../components/common/Container';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { EventCard } from '../../components/events/EventCard';
import { listPublicEventsRequest } from '../../services/eventService';
import { EVENT_CATEGORIES, EVENT_MODES } from '../../utils/eventConstants';
import { cn } from '../../utils/cn';

const INITIAL_FILTERS = {
  search: '',
  category: '',
  mode: '',
  date: '',
  sort: 'upcoming',
  page: 1,
};

function EventCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="h-44 animate-pulse bg-slate-100" />
      <div className="space-y-3 p-5">
        <div className="h-3 w-24 animate-pulse rounded bg-slate-100" />
        <div className="h-5 w-3/4 animate-pulse rounded bg-slate-100" />
        <div className="h-3 w-full animate-pulse rounded bg-slate-100" />
        <div className="h-9 w-full animate-pulse rounded-xl bg-slate-100" />
      </div>
    </div>
  );
}

export function EventsDiscoveryPage() {
  const [events, setEvents] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchEvents = useCallback(async (signal) => {
    setIsLoading(true);
    setError('');
    try {
      const params = {
        page: filters.page,
        limit: 9,
        sort: filters.sort,
        ...(filters.search.trim() ? { search: filters.search.trim() } : {}),
        ...(filters.category ? { category: filters.category } : {}),
        ...(filters.mode ? { mode: filters.mode } : {}),
        ...(filters.date ? { date: filters.date } : {}),
      };
      const data = await listPublicEventsRequest(params, signal);
      if (signal?.aborted) return;
      setEvents(data.events || []);
      setPagination(data.pagination || { total: 0, page: 1, totalPages: 1 });
    } catch (err) {
      if (err.code === 'CANCELLED' || signal?.aborted) return;
      setError(err.message || 'Unable to load published events right now.');
    } finally {
      if (!signal?.aborted) setIsLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    const controller = new AbortController();
    fetchEvents(controller.signal);
    return () => controller.abort();
  }, [fetchEvents]);

  const hasActiveFilters = Boolean(
    filters.search || filters.category || filters.mode || filters.date,
  );

  return (
    <div className="bg-slate-50/60 pb-20">
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-white pt-12 pb-10">
        <div className="bg-grid-subtle mask-radial-fade pointer-events-none absolute inset-0" aria-hidden="true" />
        <Container className="relative z-10">
          <div className="max-w-2xl">
            <Badge tone="brand" icon={Compass}>
              Live Campus Events
            </Badge>
            <h1 className="mt-4 text-3xl font-extrabold tracking-[-0.035em] text-navy-900 sm:text-4xl">
              Discover campus events &amp; activities
            </h1>
            <p className="mt-3 text-base leading-relaxed text-slate-600">
              Search hackathons, workshops, seminars, and cultural nights published by verified
              campus organizers.
            </p>
          </div>

          <div className="mt-7 grid gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[var(--shadow-card)] md:grid-cols-12">
            <div className="relative md:col-span-5">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Search events"
                placeholder="Search by title, venue, or tag..."
                value={filters.search}
                onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value, page: 1 }))}
                className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/60 pr-3.5 pl-10 text-sm text-navy-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <select
              aria-label="Filter by mode"
              value={filters.mode}
              onChange={(e) => setFilters((prev) => ({ ...prev, mode: e.target.value, page: 1 }))}
              className="h-11 rounded-xl border border-slate-200 bg-slate-50/60 px-3 text-sm text-navy-900 focus:border-indigo-500 focus:bg-white focus:outline-none md:col-span-2"
            >
              <option value="">All Modes</option>
              {EVENT_MODES.map((mode) => (
                <option key={mode} value={mode}>{mode}</option>
              ))}
            </select>

            <input
              type="date"
              aria-label="Filter by date"
              value={filters.date}
              onChange={(e) => setFilters((prev) => ({ ...prev, date: e.target.value, page: 1 }))}
              className="h-11 rounded-xl border border-slate-200 bg-slate-50/60 px-3 text-sm text-navy-900 focus:border-indigo-500 focus:bg-white focus:outline-none md:col-span-3"
            />

            <select
              aria-label="Sort events"
              value={filters.sort}
              onChange={(e) => setFilters((prev) => ({ ...prev, sort: e.target.value, page: 1 }))}
              className="h-11 rounded-xl border border-slate-200 bg-slate-50/60 px-3 text-sm text-navy-900 focus:border-indigo-500 focus:bg-white focus:outline-none md:col-span-2"
            >
              <option value="upcoming">Upcoming</option>
              <option value="recent">Recently Added</option>
              <option value="deadline">Registration Deadline</option>
              <option value="popular">Popular</option>
            </select>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label="Category filters">
            <button
              type="button"
              onClick={() => setFilters((prev) => ({ ...prev, category: '', page: 1 }))}
              className={cn(
                'cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors',
                filters.category === ''
                  ? 'bg-navy-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100',
              )}
            >
              All Categories
            </button>
            {EVENT_CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setFilters((prev) => ({ ...prev, category, page: 1 }))}
                className={cn(
                  'cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors',
                  filters.category === category
                    ? 'bg-indigo-600 text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:text-indigo-700',
                )}
              >
                {category}
              </button>
            ))}
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => setFilters(INITIAL_FILTERS)}
                className="ml-auto cursor-pointer text-xs font-semibold text-indigo-700 hover:text-indigo-900"
              >
                Clear filters
              </button>
            )}
          </div>
        </Container>
      </section>

      <Container className="mt-10">
        {error ? (
          <div
            role="alert"
            className="flex flex-col items-start gap-4 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-900 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" aria-hidden="true" />
              <div>
                <h2 className="text-sm font-bold">Could not load events</h2>
                <p className="mt-1 text-xs text-rose-800">{error}</p>
              </div>
            </div>
            <Button variant="secondary" size="sm" iconLeft={RefreshCw} onClick={() => fetchEvents()}>
              Retry
            </Button>
          </div>
        ) : isLoading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <EventCardSkeleton key={n} />
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
              <CalendarX2 className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-navy-900">No events found</h2>
            <p className="mx-auto mt-2 max-w-sm text-sm text-slate-500">
              {hasActiveFilters
                ? 'Try clearing or broadening your search, category, mode, or date filters.'
                : 'No published events are available yet. Check back soon as organizers publish new activities.'}
            </p>
            {hasActiveFilters && (
              <div className="mt-5">
                <Button variant="secondary" size="sm" onClick={() => setFilters(INITIAL_FILTERS)}>
                  Reset Filters
                </Button>
              </div>
            )}
          </div>
        ) : (
          <>
            <p className="mb-5 text-xs font-medium text-slate-500">
              Showing {events.length} of {pagination.total} published event
              {pagination.total === 1 ? '' : 's'}
            </p>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {events.map((ev) => (
                <EventCard key={ev.id} event={ev} />
              ))}
            </div>

            {pagination.totalPages > 1 && (
              <div className="mt-10 flex items-center justify-between border-t border-slate-200 pt-6 text-sm text-slate-600">
                <span>
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={pagination.page <= 1}
                    onClick={() => setFilters((prev) => ({ ...prev, page: prev.page - 1 }))}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => setFilters((prev) => ({ ...prev, page: prev.page + 1 }))}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </Container>
    </div>
  );
}
