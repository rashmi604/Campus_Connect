import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  ExternalLink,
  Search,
  Sparkles,
} from 'lucide-react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { ConfirmationModal } from '../../components/admin/ConfirmationModal';
import { Button } from '../../components/common/Button';
import { LoadingState } from '../../components/common/LoadingState';
import { Pagination } from '../../components/common/Pagination';
import { adminService } from '../../services/adminService';
import {
  formatShortDate,
  MODERATION_BADGE_STYLES,
  OPPORTUNITY_CATEGORIES,
} from '../../utils/platformConstants';

export function AdminOpportunitiesPage() {
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [modal, setModal] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  const [searchInput, setSearchInput] = useState('');
  const [filters, setFilters] = useState({
    search: '',
    category: '',
    moderationStatus: '',
    page: 1,
  });

  const loadOpportunities = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await adminService.listOpportunities({ ...filters, limit: 15 });
      setItems(data.opportunities || []);
      setPagination(data.pagination || { page: 1, total: 0, totalPages: 1 });
    } catch (err) {
      setError(err?.message || 'Unable to load opportunities.');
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

  const handleModerate = async (reason = '') => {
    if (!modal) return;
    setIsSaving(true);
    setError('');
    try {
      await adminService.moderateOpportunity(modal.item.id, {
        ...modal.payload,
        ...(reason ? { reason } : {}),
      });
      setFeedback(`Updated "${modal.item.title}" successfully.`);
      setModal(null);
      await loadOpportunities();
    } catch (err) {
      setError(err?.message || 'Moderation action failed.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleFeatured = async (item) => {
    try {
      await adminService.moderateOpportunity(item.id, { featured: !item.featured });
      setItems((prev) =>
        prev.map((row) => (row.id === item.id ? { ...row, featured: !row.featured } : row)),
      );
    } catch (err) {
      setError(err?.message || 'Could not update featured state.');
    }
  };

  return (
    <AdminLayout
      title="Opportunity Moderation"
      subtitle="Review pending submissions, approve listings, and manage featured items"
      actions={
        <Button
          size="sm"
          variant="secondary"
          iconLeft={Download}
          onClick={() => adminService.exportCsv('opportunities')}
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
            placeholder="Search opportunities..."
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/60 pr-3 pl-9 text-sm"
          />
        </div>
        <select
          aria-label="Filter by category"
          value={filters.category}
          onChange={(e) => setFilters((prev) => ({ ...prev, category: e.target.value, page: 1 }))}
          className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm sm:col-span-3"
        >
          <option value="">All Categories</option>
          {OPPORTUNITY_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select
          aria-label="Filter by moderation status"
          value={filters.moderationStatus}
          onChange={(e) =>
            setFilters((prev) => ({ ...prev, moderationStatus: e.target.value, page: 1 }))
          }
          className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm sm:col-span-3"
        >
          <option value="">All Moderation States</option>
          <option value="Pending">Pending</option>
          <option value="Approved">Approved</option>
          <option value="Rejected">Rejected</option>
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
        <LoadingState label="Loading moderation queue..." />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[var(--shadow-subtle)]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3">Opportunity</th>
                  <th className="px-4 py-3">Submitted By</th>
                  <th className="px-4 py-3">Deadline</th>
                  <th className="px-4 py-3">Moderation</th>
                  <th className="px-4 py-3">Featured</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-navy-900">{item.title}</p>
                      <p className="text-xs text-slate-500">
                        {item.organization} · {item.category}
                      </p>
                      {item.applicationUrl && (
                        <a
                          href={item.applicationUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700 hover:underline"
                        >
                          Verify URL <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      {item.postedBy?.fullName || '—'}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      {formatShortDate(item.applicationDeadline)}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${MODERATION_BADGE_STYLES[item.moderationStatus] || 'bg-slate-100 text-slate-700'}`}
                      >
                        {item.moderationStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() => handleToggleFeatured(item)}
                        className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                          item.featured
                            ? 'bg-violet-600 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-violet-50 hover:text-violet-700'
                        }`}
                      >
                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                        {item.featured ? 'Featured' : 'Feature'}
                      </button>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        {item.moderationStatus !== 'Approved' && (
                          <button
                            type="button"
                            onClick={() =>
                              setModal({
                                item,
                                title: 'Approve & Publish Opportunity?',
                                description: `Approve "${item.title}" so students can discover and bookmark it.`,
                                confirmLabel: 'Approve',
                                confirmVariant: 'primary',
                                requireReason: false,
                                payload: { moderationStatus: 'Approved', publicationStatus: 'Published' },
                              })
                            }
                            className="cursor-pointer rounded-lg border border-emerald-200 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                          >
                            Approve
                          </button>
                        )}
                        {item.moderationStatus !== 'Rejected' && (
                          <button
                            type="button"
                            onClick={() =>
                              setModal({
                                item,
                                title: 'Reject Opportunity?',
                                description: `The listing owner will be notified with your moderation note.`,
                                confirmLabel: 'Reject',
                                confirmVariant: 'danger',
                                requireReason: true,
                                payload: { moderationStatus: 'Rejected' },
                              })
                            }
                            className="cursor-pointer rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                          >
                            Reject
                          </button>
                        )}
                        {item.publicationStatus !== 'Archived' && (
                          <button
                            type="button"
                            onClick={() =>
                              setModal({
                                item,
                                title: 'Archive Opportunity?',
                                description: `Remove "${item.title}" from active listings while preserving records.`,
                                confirmLabel: 'Archive',
                                confirmVariant: 'primary',
                                requireReason: false,
                                payload: { publicationStatus: 'Archived' },
                              })
                            }
                            className="cursor-pointer rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                          >
                            Archive
                          </button>
                        )}
                      </div>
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
        open={Boolean(modal)}
        title={modal?.title || ''}
        description={modal?.description || ''}
        confirmLabel={modal?.confirmLabel || 'Confirm'}
        confirmVariant={modal?.confirmVariant || 'primary'}
        requireReason={Boolean(modal?.requireReason)}
        isLoading={isSaving}
        onConfirm={handleModerate}
        onClose={() => setModal(null)}
      />
    </AdminLayout>
  );
}
