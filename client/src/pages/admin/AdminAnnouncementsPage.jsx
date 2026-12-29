import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Archive,
  CheckCircle2,
  Eye,
  Plus,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { Button } from '../../components/common/Button';
import { LoadingState } from '../../components/common/LoadingState';
import { Pagination } from '../../components/common/Pagination';
import { adminService } from '../../services/adminService';
import { announcementService } from '../../services/announcementService';
import {
  ANNOUNCEMENT_AUDIENCES,
  ANNOUNCEMENT_CATEGORIES,
  ANNOUNCEMENT_PRIORITIES,
  formatShortDate,
  PRIORITY_BADGE_STYLES,
} from '../../utils/platformConstants';

const EMPTY_FORM = {
  title: '',
  summary: '',
  content: '',
  category: 'General',
  audience: 'All',
  priority: 'Normal',
  expiresAt: '',
};

export function AdminAnnouncementsPage() {
  const [announcements, setAnnouncements] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [page, setPage] = useState(1);

  const [showEditor, setShowEditor] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [isSaving, setIsSaving] = useState(false);

  const loadAnnouncements = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await adminService.listAnnouncements({ page, limit: 12 });
      setAnnouncements(data.announcements || []);
      setPagination(data.pagination || { page: 1, total: 0, totalPages: 1 });
    } catch (err) {
      setError(err?.message || 'Unable to load announcements.');
    } finally {
      setIsLoading(false);
    }
  }, [page]);

  useEffect(() => {
    loadAnnouncements();
  }, [loadAnnouncements]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setPreviewMode(false);
    setShowEditor(true);
  };

  const openEdit = (item) => {
    setEditingId(item.id);
    setForm({
      title: item.title,
      summary: item.summary || '',
      content: item.content,
      category: item.category,
      audience: item.audience,
      priority: item.priority,
      expiresAt: item.expiresAt ? item.expiresAt.slice(0, 10) : '',
    });
    setPreviewMode(false);
    setShowEditor(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    setError('');
    setFeedback('');
    try {
      const payload = {
        ...form,
        expiresAt: form.expiresAt ? new Date(`${form.expiresAt}T23:59:59Z`).toISOString() : null,
      };
      if (editingId) {
        await announcementService.update(editingId, payload);
        setFeedback('Announcement updated.');
      } else {
        await announcementService.create(payload);
        setFeedback('Draft announcement created.');
      }
      setShowEditor(false);
      await loadAnnouncements();
    } catch (err) {
      setError(err?.message || 'Could not save announcement.');
    } finally {
      setIsSaving(false);
    }
  };

  const handlePublish = async (item) => {
    setError('');
    try {
      await announcementService.publish(item.id);
      setFeedback(`Published "${item.title}" and notified audience (${item.audience}).`);
      await loadAnnouncements();
    } catch (err) {
      setError(err?.message || 'Could not publish announcement.');
    }
  };

  const handleArchive = async (item) => {
    setError('');
    try {
      await announcementService.archive(item.id);
      setFeedback(`Archived "${item.title}".`);
      await loadAnnouncements();
    } catch (err) {
      setError(err?.message || 'Could not archive announcement.');
    }
  };

  const handleDelete = async (item) => {
    setError('');
    try {
      await announcementService.remove(item.id);
      setFeedback(`Deleted draft "${item.title}".`);
      await loadAnnouncements();
    } catch (err) {
      setError(err?.message || 'Only draft announcements can be deleted.');
    }
  };

  return (
    <AdminLayout
      title="Announcement Management"
      subtitle="Publish sanitized, audience-targeted notices with automated notifications"
      actions={
        <Button size="sm" iconLeft={Plus} onClick={openCreate}>
          New Announcement
        </Button>
      }
    >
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
        <LoadingState label="Loading announcements..." />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[var(--shadow-subtle)]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3">Notice</th>
                  <th className="px-4 py-3">Audience</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {announcements.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-navy-900">{item.title}</p>
                      <p className="text-xs text-slate-500">{item.category}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-slate-700">{item.audience}</td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${PRIORITY_BADGE_STYLES[item.priority] || PRIORITY_BADGE_STYLES.Normal}`}
                      >
                        {item.priority}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs font-semibold text-slate-700">{item.status}</td>
                    <td className="px-4 py-3.5 text-xs text-slate-500">
                      {formatShortDate(item.publishedAt || item.createdAt)}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {item.status !== 'Archived' && (
                          <button
                            type="button"
                            onClick={() => openEdit(item)}
                            className="cursor-pointer rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            Edit
                          </button>
                        )}
                        {item.status === 'Draft' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handlePublish(item)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                            >
                              <Send className="h-3 w-3" aria-hidden="true" />
                              Publish
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete draft ${item.title}`}
                              onClick={() => handleDelete(item)}
                              className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </>
                        )}
                        {item.status === 'Published' && (
                          <button
                            type="button"
                            onClick={() => handleArchive(item)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                          >
                            <Archive className="h-3 w-3" aria-hidden="true" />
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

      <Pagination page={pagination.page} totalPages={pagination.totalPages} onPageChange={setPage} />

      {showEditor && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Announcement editor"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 className="text-lg font-bold text-navy-900">
                {editingId ? 'Edit Announcement' : 'Create Announcement Draft'}
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewMode((prev) => !prev)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  {previewMode ? 'Edit' : 'Preview'}
                </button>
                <button
                  type="button"
                  aria-label="Close editor"
                  onClick={() => setShowEditor(false)}
                  className="cursor-pointer rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {previewMode ? (
              <div className="mt-5 space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-5">
                <div className="flex flex-wrap gap-2">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${PRIORITY_BADGE_STYLES[form.priority]}`}>
                    {form.priority}
                  </span>
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-slate-700">
                    {form.category} · {form.audience}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-navy-900">{form.title || 'Untitled Notice'}</h3>
                <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
                  {form.content || 'Start writing announcement content...'}
                </p>
              </div>
            ) : (
              <form onSubmit={handleSave} className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-slate-700">Title *</label>
                  <input
                    required
                    minLength={4}
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700">Category</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
                  >
                    {ANNOUNCEMENT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700">Audience</label>
                  <select
                    value={form.audience}
                    onChange={(e) => setForm({ ...form, audience: e.target.value })}
                    className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
                  >
                    {ANNOUNCEMENT_AUDIENCES.map((a) => <option key={a} value={a}>{a}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700">Priority</label>
                  <select
                    value={form.priority}
                    onChange={(e) => setForm({ ...form, priority: e.target.value })}
                    className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
                  >
                    {ANNOUNCEMENT_PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700">Expiry Date (optional)</label>
                  <input
                    type="date"
                    value={form.expiresAt}
                    onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
                    className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-slate-700">Summary</label>
                  <input
                    maxLength={280}
                    value={form.summary}
                    onChange={(e) => setForm({ ...form, summary: e.target.value })}
                    className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-slate-700">
                    Content * (plain text; HTML tags are sanitized server-side)
                  </label>
                  <textarea
                    required
                    minLength={10}
                    rows={5}
                    value={form.content}
                    onChange={(e) => setForm({ ...form, content: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 p-3 text-sm"
                  />
                </div>
                <div className="flex justify-end gap-2 sm:col-span-2">
                  <Button variant="ghost" size="sm" onClick={() => setShowEditor(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" size="sm" disabled={isSaving}>
                    {isSaving ? 'Saving...' : 'Save Draft'}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
