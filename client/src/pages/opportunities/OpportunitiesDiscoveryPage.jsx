import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Bookmark,
  Briefcase,
  RefreshCw,
  Search,
  Sparkles,
} from 'lucide-react';
import { Container } from '../../components/common/Container';
import { Button } from '../../components/common/Button';
import { Pagination } from '../../components/common/Pagination';
import { OpportunityCard } from '../../components/opportunities/OpportunityCard';
import { useAuth } from '../../hooks/useAuth';
import { opportunityService } from '../../services/opportunityService';
import {
  OPPORTUNITY_CATEGORIES,
  OPPORTUNITY_MODES,
  OPPORTUNITY_TYPES,
} from '../../utils/platformConstants';
import { cn } from '../../utils/cn';

export function OpportunitiesDiscoveryPage() {
  const { user, isAuthenticated } = useAuth();
  const isStudent = isAuthenticated && user?.role === 'student';

  const [opportunities, setOpportunities] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [savingId, setSavingId] = useState(null);

  const [searchInput, setSearchInput] = useState('');
  const [filters, setFilters] = useState({
    search: '',
    category: '',
    type: '',
    mode: '',
    deadline: '',
    featured: '',
    sort: 'featured',
    page: 1,
  });

  const loadOpportunities = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await opportunityService.listPublic({
        ...filters,
        limit: 9,
      });
      setOpportunities(data.opportunities || []);
      setPagination(data.pagination || { page: 1, total: 0, totalPages: 1 });
    } catch (err) {
      setError(err?.message || 'Unable to load opportunities right now.');
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadOpportunities();
  }, [loadOpportunities]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((prev) =>
        prev.search === searchInput.trim() ? prev : { ...prev, search: searchInput.trim(), page: 1 },
      );
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const handleToggleSave = async (opportunity) => {
    if (!isStudent) return;
    setSavingId(opportunity.id);
    setFeedback('');
    try {
      if (opportunity.isSaved) {
        await opportunityService.unsave(opportunity.id);
      } else {
        await opportunityService.save(opportunity.id);
      }
      setOpportunities((prev) =>
        prev.map((item) =>
          item.id === opportunity.id ? { ...item, isSaved: !opportunity.isSaved } : item,
        ),
      );
      setFeedback(
        opportunity.isSaved
          ? `Removed "${opportunity.title}" from saved opportunities.`
          : `Saved "${opportunity.title}" to your bookmarks.`,
      );
    } catch (err) {
      setError(err?.message || 'Could not update bookmark status.');
    } finally {
      setSavingId(null);
    }
  };

  const resetFilters = () => {
    setSearchInput('');
    setFilters({
      search: '',
      category: '',
      type: '',
      mode: '',
      deadline: '',
      featured: '',
      sort: 'featured',
      page: 1,
    });
  };

  return (
    <div className="bg-slate-50/70 pb-16">
      <section className="border-b border-slate-200/80 bg-white py-12 sm:py-16">
        <Container>
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
                Campus Opportunities Hub
              </span>
              <h1 className="mt-4 font-[var(--font-display)] text-3xl font-extrabold tracking-[-0.03em] text-navy-900 sm:text-4xl">
                Internships, Fellowships & Growth Opportunities
              </h1>
              <p className="mt-3 text-base leading-relaxed text-slate-600">
                Explore curated, admin-approved internships, scholarships, hackathons, and training
                programs built for college students.
              </p>
            </div>

            {isStudent && (
              <Button to="/opportunities/saved" variant="secondary" iconLeft={Bookmark}>
                Saved Opportunities
              </Button>
            )}
          </div>

          <div className="mt-8 grid gap-3 md:grid-cols-12">
            <div className="relative md:col-span-5">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search title, organization, or skill..."
                aria-label="Search opportunities"
                className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/60 pr-4 pl-10 text-sm text-navy-900 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100 focus:outline-none"
              />
            </div>

            <select
              aria-label="Filter by mode"
              value={filters.mode}
              onChange={(e) => setFilters((prev) => ({ ...prev, mode: e.target.value, page: 1 }))}
              className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:border-indigo-400 focus:outline-none md:col-span-2"
            >
              <option value="">All Modes</option>
              {OPPORTUNITY_MODES.map((mode) => (
                <option key={mode} value={mode}>
                  {mode}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by type"
              value={filters.type}
              onChange={(e) => setFilters((prev) => ({ ...prev, type: e.target.value, page: 1 }))}
              className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:border-indigo-400 focus:outline-none md:col-span-2"
            >
              <option value="">All Types</option>
              {OPPORTUNITY_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by deadline"
              value={filters.deadline}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, deadline: e.target.value, page: 1 }))
              }
              className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:border-indigo-400 focus:outline-none md:col-span-3"
            >
              <option value="">Any Upcoming Deadline</option>
              <option value="week">Closing in 7 days</option>
              <option value="month">Closing in 30 days</option>
            </select>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setFilters((prev) => ({ ...prev, category: '', page: 1 }))}
                className={cn(
                  'cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors',
                  filters.category === ''
                    ? 'bg-navy-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200',
                )}
              >
                All
              </button>
              {OPPORTUNITY_CATEGORIES.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => setFilters((prev) => ({ ...prev, category, page: 1 }))}
                  className={cn(
                    'cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors',
                    filters.category === category
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200',
                  )}
                >
                  {category}
                </button>
              ))}
              <button
                type="button"
                onClick={() =>
                  setFilters((prev) => ({
                    ...prev,
                    featured: prev.featured === 'true' ? '' : 'true',
                    page: 1,
                  }))
                }
                className={cn(
                  'inline-flex cursor-pointer items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors',
                  filters.featured === 'true'
                    ? 'bg-violet-600 text-white'
                    : 'bg-violet-50 text-violet-700 hover:bg-violet-100',
                )}
              >
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                Featured Only
              </button>
            </div>

            <select
              aria-label="Sort opportunities"
              value={filters.sort}
              onChange={(e) => setFilters((prev) => ({ ...prev, sort: e.target.value, page: 1 }))}
              className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 focus:border-indigo-400 focus:outline-none"
            >
              <option value="featured">Featured & Soonest</option>
              <option value="deadline">Earliest Deadline</option>
              <option value="recent">Recently Added</option>
            </select>
          </div>
        </Container>
      </section>

      <Container className="mt-8">
        {feedback && (
          <div
            role="status"
            className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800"
          >
            {feedback}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-6 flex flex-col items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-5 text-rose-900 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
              <p className="text-sm">{error}</p>
            </div>
            <Button size="sm" variant="secondary" iconLeft={RefreshCw} onClick={loadOpportunities}>
              Retry
            </Button>
          </div>
        )}

        {isLoading ? (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3" aria-label="Loading opportunities">
            {[1, 2, 3, 4, 5, 6].map((idx) => (
              <div
                key={idx}
                className="h-64 animate-pulse rounded-2xl border border-slate-200/70 bg-white p-5"
              >
                <div className="flex items-center gap-3">
                  <div className="h-11 w-11 rounded-xl bg-slate-100" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 w-24 rounded bg-slate-100" />
                    <div className="h-4 w-40 rounded bg-slate-100" />
                  </div>
                </div>
                <div className="mt-5 space-y-2">
                  <div className="h-3 w-full rounded bg-slate-100" />
                  <div className="h-3 w-5/6 rounded bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        ) : opportunities.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <Briefcase className="mx-auto h-10 w-10 text-slate-300" aria-hidden="true" />
            <h2 className="mt-4 text-lg font-bold text-navy-900">No opportunities found</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
              Try broadening your filters or check back soon as approved listings are added.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button variant="secondary" size="sm" onClick={resetFilters}>
                Clear Filters
              </Button>
              <Link
                to="/events"
                className="inline-flex items-center rounded-xl bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
              >
                Browse Campus Events
              </Link>
            </div>
          </div>
        ) : (
          <>
            <p className="mb-4 text-xs font-medium text-slate-500">
              Showing {opportunities.length} of {pagination.total} approved{' '}
              {pagination.total === 1 ? 'opportunity' : 'opportunities'}
            </p>
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {opportunities.map((opp) => (
                <OpportunityCard
                  key={opp.id}
                  opportunity={opp}
                  canSave={isStudent}
                  isSaving={savingId === opp.id}
                  onToggleSave={handleToggleSave}
                />
              ))}
            </div>
            <div className="mt-8">
              <Pagination
                page={pagination.page}
                totalPages={pagination.totalPages}
                onPageChange={(page) => setFilters((prev) => ({ ...prev, page }))}
              />
            </div>
          </>
        )}
      </Container>
    </div>
  );
}
