import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Bookmark, RefreshCw, Search } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { OpportunityCard } from '../../components/opportunities/OpportunityCard';
import { LoadingState } from '../../components/common/LoadingState';
import { Button } from '../../components/common/Button';
import { Pagination } from '../../components/common/Pagination';
import { opportunityService } from '../../services/opportunityService';
import { OPPORTUNITY_CATEGORIES, OPPORTUNITY_MODES } from '../../utils/platformConstants';

export function SavedOpportunitiesPage() {
  const [opportunities, setOpportunities] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [savingId, setSavingId] = useState(null);

  const [searchInput, setSearchInput] = useState('');
  const [filters, setFilters] = useState({
    search: '',
    category: '',
    mode: '',
    page: 1,
  });

  const loadSaved = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await opportunityService.listSaved({ ...filters, limit: 9 });
      setOpportunities(data.opportunities || []);
      setPagination(data.pagination || { page: 1, total: 0, totalPages: 1 });
    } catch (err) {
      setError(err?.message || 'Unable to load saved opportunities.');
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadSaved();
  }, [loadSaved]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((prev) =>
        prev.search === searchInput.trim() ? prev : { ...prev, search: searchInput.trim(), page: 1 },
      );
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const handleUnsave = async (opportunity) => {
    setSavingId(opportunity.id);
    try {
      await opportunityService.unsave(opportunity.id);
      setOpportunities((prev) => prev.filter((item) => item.id !== opportunity.id));
      setPagination((prev) => ({ ...prev, total: Math.max(0, prev.total - 1) }));
    } catch (err) {
      setError(err?.message || 'Failed to remove bookmark.');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <DashboardLayout
      title="Saved Opportunities"
      subtitle="Bookmarks stored securely in your CampusConnect account"
    >
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[var(--shadow-subtle)] sm:flex-row">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search saved listings..."
            aria-label="Search saved opportunities"
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/60 pr-3 pl-9 text-sm focus:border-indigo-400 focus:bg-white focus:outline-none"
          />
        </div>
        <select
          aria-label="Filter saved by category"
          value={filters.category}
          onChange={(e) => setFilters((prev) => ({ ...prev, category: e.target.value, page: 1 }))}
          className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700"
        >
          <option value="">All Categories</option>
          {OPPORTUNITY_CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter saved by mode"
          value={filters.mode}
          onChange={(e) => setFilters((prev) => ({ ...prev, mode: e.target.value, page: 1 }))}
          className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700"
        >
          <option value="">All Modes</option>
          {OPPORTUNITY_MODES.map((mode) => (
            <option key={mode} value={mode}>
              {mode}
            </option>
          ))}
        </select>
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
          <Button size="sm" variant="secondary" iconLeft={RefreshCw} onClick={loadSaved}>
            Retry
          </Button>
        </div>
      )}

      {isLoading ? (
        <LoadingState label="Loading saved opportunities..." />
      ) : opportunities.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <Bookmark className="mx-auto h-10 w-10 text-slate-300" aria-hidden="true" />
          <h2 className="mt-4 text-base font-bold text-navy-900">No saved opportunities yet</h2>
          <p className="mt-2 text-sm text-slate-500">
            Bookmark internships, scholarships, and hackathons to track deadlines in one place.
          </p>
          <Button to="/opportunities" className="mt-6" size="sm">
            Explore Opportunities
          </Button>
        </div>
      ) : (
        <>
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {opportunities.map((opp) => (
              <OpportunityCard
                key={opp.id}
                opportunity={{ ...opp, isSaved: true }}
                canSave
                isSaving={savingId === opp.id}
                onToggleSave={handleUnsave}
              />
            ))}
          </div>
          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={(page) => setFilters((prev) => ({ ...prev, page }))}
          />
        </>
      )}
    </DashboardLayout>
  );
}
