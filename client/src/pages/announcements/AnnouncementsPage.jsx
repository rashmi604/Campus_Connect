import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, Megaphone, RefreshCw, Search } from 'lucide-react';
import { Container } from '../../components/common/Container';
import { Button } from '../../components/common/Button';
import { Pagination } from '../../components/common/Pagination';
import { announcementService } from '../../services/announcementService';
import {
  ANNOUNCEMENT_CATEGORIES,
  ANNOUNCEMENT_PRIORITIES,
  formatShortDate,
  PRIORITY_BADGE_STYLES,
} from '../../utils/platformConstants';

export function AnnouncementsPage() {
  const [announcements, setAnnouncements] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchInput, setSearchInput] = useState('');
  const [filters, setFilters] = useState({
    search: '',
    category: '',
    priority: '',
    page: 1,
  });

  const loadAnnouncements = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await announcementService.listPublic({ ...filters, limit: 10 });
      setAnnouncements(data.announcements || []);
      setPagination(data.pagination || { page: 1, total: 0, totalPages: 1 });
    } catch (err) {
      setError(err?.message || 'Unable to load announcements.');
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadAnnouncements();
  }, [loadAnnouncements]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((prev) =>
        prev.search === searchInput.trim() ? prev : { ...prev, search: searchInput.trim(), page: 1 },
      );
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  return (
    <div className="bg-slate-50/70 pb-16">
      <section className="border-b border-slate-200/80 bg-white py-12 sm:py-16">
        <Container>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
            Campus Notices
          </span>
          <h1 className="mt-4 font-[var(--font-display)] text-3xl font-extrabold tracking-[-0.03em] text-navy-900 sm:text-4xl">
            Official Campus Announcements
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-600">
            Verified notices, schedule updates, and platform announcements curated for students
            and event organizers.
          </p>

          <div className="mt-8 grid gap-3 sm:grid-cols-12">
            <div className="relative sm:col-span-6">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search announcements..."
                aria-label="Search announcements"
                className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/60 pr-4 pl-10 text-sm focus:border-indigo-400 focus:bg-white focus:outline-none"
              />
            </div>
            <select
              aria-label="Filter by category"
              value={filters.category}
              onChange={(e) => setFilters((prev) => ({ ...prev, category: e.target.value, page: 1 }))}
              className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 sm:col-span-3"
            >
              <option value="">All Categories</option>
              {ANNOUNCEMENT_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <select
              aria-label="Filter by priority"
              value={filters.priority}
              onChange={(e) => setFilters((prev) => ({ ...prev, priority: e.target.value, page: 1 }))}
              className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 sm:col-span-3"
            >
              <option value="">All Priorities</option>
              {ANNOUNCEMENT_PRIORITIES.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>
        </Container>
      </section>

      <Container className="mt-8">
        {error && (
          <div
            role="alert"
            className="mb-6 flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900"
          >
            <span className="inline-flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-rose-600" aria-hidden="true" />
              {error}
            </span>
            <Button size="sm" variant="secondary" iconLeft={RefreshCw} onClick={loadAnnouncements}>
              Retry
            </Button>
          </div>
        )}

        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((idx) => (
              <div key={idx} className="h-32 animate-pulse rounded-2xl bg-white p-6" />
            ))}
          </div>
        ) : announcements.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <Megaphone className="mx-auto h-10 w-10 text-slate-300" aria-hidden="true" />
            <h2 className="mt-4 text-lg font-bold text-navy-900">No announcements published</h2>
            <p className="mt-2 text-sm text-slate-500">
              Official campus updates will appear here as soon as they are published.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {announcements.map((item) => (
              <article
                key={item.id}
                className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[var(--shadow-subtle)] transition-all hover:border-indigo-200 hover:shadow-[var(--shadow-card)]"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${PRIORITY_BADGE_STYLES[item.priority] || PRIORITY_BADGE_STYLES.Normal}`}
                  >
                    {item.priority}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
                    {item.category}
                  </span>
                  <span className="text-xs text-slate-400">
                    Audience: {item.audience} · Published {formatShortDate(item.publishedAt || item.createdAt)}
                  </span>
                </div>
                <h2 className="mt-3 text-lg font-bold tracking-[-0.02em] text-navy-900">
                  {item.title}
                </h2>
                <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-600">
                  {item.summary || item.content}
                </p>
                <div className="mt-4">
                  <Link
                    to={`/announcements/${item.slug}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:text-indigo-900"
                  >
                    <span>Read Announcement</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}

        <div className="mt-8">
          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={(page) => setFilters((prev) => ({ ...prev, page }))}
          />
        </div>
      </Container>
    </div>
  );
}
