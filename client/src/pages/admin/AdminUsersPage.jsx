import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Download, RefreshCw, Search } from 'lucide-react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { ConfirmationModal } from '../../components/admin/ConfirmationModal';
import { Button } from '../../components/common/Button';
import { LoadingState } from '../../components/common/LoadingState';
import { Pagination } from '../../components/common/Pagination';
import { adminService } from '../../services/adminService';
import { formatShortDate } from '../../utils/platformConstants';

export function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [modal, setModal] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  const [searchInput, setSearchInput] = useState('');
  const [filters, setFilters] = useState({ search: '', role: '', accountStatus: '', page: 1 });

  const loadUsers = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await adminService.listUsers({ ...filters, limit: 15 });
      setUsers(data.users || []);
      setPagination(data.pagination || { page: 1, total: 0, totalPages: 1 });
    } catch (err) {
      setError(err?.message || 'Unable to load users.');
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((prev) =>
        prev.search === searchInput.trim() ? prev : { ...prev, search: searchInput.trim(), page: 1 },
      );
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const handleConfirm = async (reason) => {
    if (!modal) return;
    setIsSaving(true);
    setError('');
    setFeedback('');
    try {
      if (modal.kind === 'status') {
        await adminService.updateUserStatus(modal.user.id, {
          accountStatus: modal.nextStatus,
          reason,
        });
        setFeedback(`${modal.user.fullName} is now ${modal.nextStatus}.`);
      } else if (modal.kind === 'role') {
        await adminService.updateUserRole(modal.user.id, {
          role: modal.nextRole,
          reason,
        });
        setFeedback(`${modal.user.fullName}'s role changed to ${modal.nextRole}. Active sessions revoked.`);
      }
      setModal(null);
      await loadUsers();
    } catch (err) {
      setError(err?.message || 'Action failed.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AdminLayout
      title="User Management"
      subtitle="Search accounts, assign organizer roles, and enforce suspensions safely"
      actions={
        <Button
          size="sm"
          variant="secondary"
          iconLeft={Download}
          onClick={() => adminService.exportCsv('users')}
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
            placeholder="Search by name, email, or college..."
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/60 pr-3 pl-9 text-sm"
          />
        </div>
        <select
          aria-label="Filter users by role"
          value={filters.role}
          onChange={(e) => setFilters((prev) => ({ ...prev, role: e.target.value, page: 1 }))}
          className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm sm:col-span-3"
        >
          <option value="">All Roles</option>
          <option value="student">Student</option>
          <option value="organizer">Organizer</option>
          <option value="admin">Admin</option>
        </select>
        <select
          aria-label="Filter users by status"
          value={filters.accountStatus}
          onChange={(e) =>
            setFilters((prev) => ({ ...prev, accountStatus: e.target.value, page: 1 }))
          }
          className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm sm:col-span-3"
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </select>
      </div>

      {feedback && (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          {feedback}
        </div>
      )}
      {error && (
        <div role="alert" className="flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            {error}
          </span>
          <Button size="sm" variant="secondary" iconLeft={RefreshCw} onClick={loadUsers}>
            Retry
          </Button>
        </div>
      )}

      {isLoading ? (
        <LoadingState label="Loading user directory..." />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[var(--shadow-subtle)]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3">User</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-navy-900">{u.fullName}</p>
                      <p className="text-xs text-slate-500">{u.email}</p>
                    </td>
                    <td className="px-4 py-3.5 capitalize">
                      <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                        {u.role}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 capitalize">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          u.accountStatus === 'active'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {u.accountStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-500">
                      {formatShortDate(u.createdAt)}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      {u.role === 'admin' ? (
                        <span className="text-xs text-slate-400">Protected</span>
                      ) : (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setModal({
                                kind: 'role',
                                user: u,
                                nextRole: u.role === 'student' ? 'organizer' : 'student',
                              })
                            }
                            className="cursor-pointer rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
                          >
                            {u.role === 'student' ? 'Make Organizer' : 'Set Student'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setModal({
                                kind: 'status',
                                user: u,
                                nextStatus: u.accountStatus === 'active' ? 'suspended' : 'active',
                              })
                            }
                            className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                              u.accountStatus === 'active'
                                ? 'border-rose-200 text-rose-700 hover:bg-rose-50'
                                : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                            }`}
                          >
                            {u.accountStatus === 'active' ? 'Suspend' : 'Reactivate'}
                          </button>
                        </div>
                      )}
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
        title={
          modal?.kind === 'role'
            ? `Change Role to ${modal.nextRole}?`
            : modal?.nextStatus === 'suspended'
              ? 'Suspend Account?'
              : 'Reactivate Account?'
        }
        description={
          modal?.kind === 'role'
            ? `Existing sessions for ${modal.user.fullName} will be revoked so permissions update cleanly.`
            : modal?.nextStatus === 'suspended'
              ? `${modal.user.fullName} will immediately be signed out and blocked from logging in.`
              : `Restore login access for ${modal?.user.fullName}.`
        }
        confirmLabel={modal?.kind === 'role' ? 'Update Role' : modal?.nextStatus === 'suspended' ? 'Suspend' : 'Reactivate'}
        confirmVariant={modal?.nextStatus === 'suspended' ? 'danger' : 'primary'}
        requireReason
        isLoading={isSaving}
        onConfirm={handleConfirm}
        onClose={() => setModal(null)}
      />
    </AdminLayout>
  );
}
