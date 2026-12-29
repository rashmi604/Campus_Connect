import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Briefcase,
  CheckCircle2,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { Button } from '../../components/common/Button';
import { LoadingState } from '../../components/common/LoadingState';
import { Pagination } from '../../components/common/Pagination';
import { opportunityService } from '../../services/opportunityService';
import {
  formatShortDate,
  MODERATION_BADGE_STYLES,
  OPPORTUNITY_CATEGORIES,
  OPPORTUNITY_MODES,
  OPPORTUNITY_TYPES,
} from '../../utils/platformConstants';

const EMPTY_FORM = {
  title: '',
  organization: '',
  category: 'Internship',
  opportunityType: 'Summer',
  mode: 'Online',
  location: 'Remote',
  shortDescription: '',
  description: '',
  applicationUrl: '',
  applicationDeadline: '',
  compensation: '',
  eligibility: 'Open to all enrolled students',
  requiredSkillsText: '',
  publicationStatus: 'Published',
};

export function OrganizerOpportunitiesPage() {
  const [opportunities, setOpportunities] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [page, setPage] = useState(1);

  const loadMine = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await opportunityService.listMine({ page, limit: 10 });
      setOpportunities(data.opportunities || []);
      setPagination(data.pagination || { page: 1, total: 0, totalPages: 1 });
    } catch (err) {
      setError(err?.message || 'Unable to load your submitted opportunities.');
    } finally {
      setIsLoading(false);
    }
  }, [page]);

  useEffect(() => {
    loadMine();
  }, [loadMine]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError('');
    setSuccess('');
    try {
      const requiredSkills = form.requiredSkillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 15);

      await opportunityService.create({
        title: form.title,
        organization: form.organization,
        category: form.category,
        opportunityType: form.opportunityType,
        mode: form.mode,
        location: form.location,
        shortDescription: form.shortDescription,
        description: form.description,
        applicationUrl: form.applicationUrl,
        applicationDeadline: form.applicationDeadline,
        compensation: form.compensation,
        eligibility: form.eligibility,
        requiredSkills,
        publicationStatus: form.publicationStatus,
      });

      setShowModal(false);
      setForm(EMPTY_FORM);
      setSuccess('Opportunity submitted! It will appear publicly once approved by an admin.');
      await loadMine();
    } catch (err) {
      setError(err?.message || 'Could not submit opportunity. Check all required fields.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (opportunity) => {
    try {
      await opportunityService.remove(opportunity.id);
      setSuccess(`Deleted "${opportunity.title}".`);
      await loadMine();
    } catch (err) {
      setError(err?.message || 'Could not delete opportunity.');
    }
  };

  return (
    <DashboardLayout
      title="Opportunities Management"
      subtitle="Submit internships, scholarships, and programs for admin review"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          Organizer submissions enter <span className="font-semibold">Pending</span> moderation before
          appearing publicly.
        </p>
        <Button iconLeft={Plus} size="sm" onClick={() => setShowModal(true)}>
          Submit Opportunity
        </Button>
      </div>

      {success && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          {success}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          {error}
        </div>
      )}

      {isLoading ? (
        <LoadingState label="Loading submitted opportunities..." />
      ) : opportunities.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <Briefcase className="mx-auto h-10 w-10 text-slate-300" aria-hidden="true" />
          <h2 className="mt-4 text-base font-bold text-navy-900">No opportunities submitted yet</h2>
          <p className="mt-1 text-sm text-slate-500">
            Share verified fellowships, internships, and competitions with CampusConnect students.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[var(--shadow-subtle)]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3">Opportunity</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Deadline</th>
                  <th className="px-4 py-3">Moderation</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {opportunities.map((opp) => (
                  <tr key={opp.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-navy-900">{opp.title}</p>
                      <p className="text-xs text-slate-500">{opp.organization}</p>
                      {opp.moderationReason && (
                        <p className="mt-1 text-xs text-rose-600">Note: {opp.moderationReason}</p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">{opp.category}</td>
                    <td className="px-4 py-3.5 text-slate-600">
                      {formatShortDate(opp.applicationDeadline)}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${MODERATION_BADGE_STYLES[opp.moderationStatus] || 'bg-slate-100 text-slate-700'}`}
                      >
                        {opp.moderationStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-slate-700">
                      {opp.publicationStatus}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(opp)}
                        aria-label={`Delete ${opp.title}`}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Pagination page={pagination.page} totalPages={pagination.totalPages} onPageChange={setPage} />

      {showModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Submit new opportunity"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 className="text-lg font-bold text-navy-900">Submit Opportunity</h2>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setShowModal(false)}
                className="cursor-pointer rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-slate-700">Title *</label>
                <input
                  required
                  minLength={3}
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm focus:border-indigo-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">Organization *</label>
                <input
                  required
                  value={form.organization}
                  onChange={(e) => setForm({ ...form, organization: e.target.value })}
                  className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm focus:border-indigo-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">Category *</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
                >
                  {OPPORTUNITY_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">Type</label>
                <select
                  value={form.opportunityType}
                  onChange={(e) => setForm({ ...form, opportunityType: e.target.value })}
                  className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
                >
                  {OPPORTUNITY_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">Mode *</label>
                <select
                  value={form.mode}
                  onChange={(e) => setForm({ ...form, mode: e.target.value })}
                  className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
                >
                  {OPPORTUNITY_MODES.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">Location</label>
                <input
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">Application Deadline *</label>
                <input
                  required
                  type="date"
                  value={form.applicationDeadline}
                  onChange={(e) => setForm({ ...form, applicationDeadline: e.target.value })}
                  className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-slate-700">Application URL (HTTPS) *</label>
                <input
                  required
                  type="url"
                  placeholder="https://careers.example.com/apply"
                  value={form.applicationUrl}
                  onChange={(e) => setForm({ ...form, applicationUrl: e.target.value })}
                  className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">Compensation / Stipend</label>
                <input
                  placeholder="e.g. $1,500/month or Unpaid"
                  value={form.compensation}
                  onChange={(e) => setForm({ ...form, compensation: e.target.value })}
                  className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">Skills (comma-separated)</label>
                <input
                  placeholder="React, Python, SQL"
                  value={form.requiredSkillsText}
                  onChange={(e) => setForm({ ...form, requiredSkillsText: e.target.value })}
                  className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-slate-700">Short Summary</label>
                <input
                  maxLength={260}
                  value={form.shortDescription}
                  onChange={(e) => setForm({ ...form, shortDescription: e.target.value })}
                  className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-slate-700">Full Description *</label>
                <textarea
                  required
                  minLength={20}
                  rows={4}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 p-3 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 sm:col-span-2">
                <Button variant="ghost" size="sm" onClick={() => setShowModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={isSubmitting}>
                  {isSubmitting ? 'Submitting...' : 'Submit for Review'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
