import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, RefreshCw, ShieldCheck } from 'lucide-react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { Button } from '../../components/common/Button';
import { LoadingState } from '../../components/common/LoadingState';
import { Pagination } from '../../components/common/Pagination';
import { adminService } from '../../services/adminService';
import { formatDateTime } from '../../utils/platformConstants';

export function AdminAuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [targetType, setTargetType] = useState('');
  const [action, setAction] = useState('');
  const [page, setPage] = useState(1);

  const loadLogs = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await adminService.listAuditLogs({
        targetType: targetType || undefined,
        action: action.trim() || undefined,
        page,
        limit: 20,
      });
      setLogs(data.logs || []);
      setPagination(data.pagination || { page: 1, total: 0, totalPages: 1 });
    } catch (err) {
      setError(err?.message || 'Unable to load audit logs.');
    } finally {
      setIsLoading(false);
    }
  }, [targetType, action, page]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  return (
    <AdminLayout
      title="Audit Logs"
      subtitle="Append-only record of sensitive administrative actions"
    >
      <div className="grid gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 sm:grid-cols-12">
        <input
          type="search"
          value={action}
          onChange={(e) => {
            setAction(e.target.value);
            setPage(1);
          }}
          placeholder="Filter by action (e.g. user.suspended, opportunity.approved)..."
          className="h-10 rounded-xl border border-slate-200 bg-slate-50/60 px-3 text-sm sm:col-span-8"
        />
        <select
          aria-label="Filter by target type"
          value={targetType}
          onChange={(e) => {
            setTargetType(e.target.value);
            setPage(1);
          }}
          className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm sm:col-span-4"
        >
          <option value="">All Targets</option>
          <option value="User">User</option>
          <option value="Event">Event</option>
          <option value="Opportunity">Opportunity</option>
          <option value="Announcement">Announcement</option>
          <option value="System">System</option>
        </select>
      </div>

      {error && (
        <div role="alert" className="flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            {error}
          </span>
          <Button size="sm" variant="secondary" iconLeft={RefreshCw} onClick={loadLogs}>
            Retry
          </Button>
        </div>
      )}

      {isLoading ? (
        <LoadingState label="Loading audit trail..." />
      ) : logs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <ShieldCheck className="mx-auto h-10 w-10 text-slate-300" aria-hidden="true" />
          <h2 className="mt-4 text-base font-bold text-navy-900">No audit entries recorded</h2>
          <p className="mt-1 text-sm text-slate-500">
            Moderation, role changes, suspensions, and announcement publications will appear here.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[var(--shadow-subtle)]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3">Timestamp</th>
                  <th className="px-4 py-3">Actor</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Target</th>
                  <th className="px-4 py-3">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                      {formatDateTime(log.createdAt)}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="text-xs font-semibold text-navy-900">
                        {log.actor?.fullName || 'System'}
                      </p>
                      <p className="text-[11px] text-slate-500">{log.actor?.email || ''}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-indigo-700">
                        {log.action}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-700">
                      {log.targetType}
                      {log.targetId ? ` (${log.targetId.slice(-6)})` : ''}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">{log.reason || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Pagination page={pagination.page} totalPages={pagination.totalPages} onPageChange={setPage} />
    </AdminLayout>
  );
}
