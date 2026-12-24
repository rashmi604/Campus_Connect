import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Download, QrCode, Search } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { Button } from '../../components/common/Button';
import { LoadingState } from '../../components/common/LoadingState';
import {
  AttendanceStatusBadge,
  RegistrationStatusBadge,
} from '../../components/events/EventStatusBadge';
import {
  exportAttendeesCsvRequest,
  listEventAttendanceRequest,
} from '../../services/eventService';
import { formatEventDateTime } from '../../utils/eventConstants';

export function OrganizerAttendeesPage() {
  const { eventId } = useParams();
  const [data, setData] = useState(null);
  const [filters, setFilters] = useState({
    search: '',
    registrationStatus: '',
    attendanceStatus: '',
    page: 1,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState('');

  const loadAttendees = useCallback(async (signal) => {
    setIsLoading(true);
    setError('');
    try {
      const response = await listEventAttendanceRequest(
        eventId,
        {
          page: filters.page,
          limit: 25,
          ...(filters.search.trim() ? { search: filters.search.trim() } : {}),
          ...(filters.registrationStatus ? { registrationStatus: filters.registrationStatus } : {}),
          ...(filters.attendanceStatus ? { attendanceStatus: filters.attendanceStatus } : {}),
        },
        signal,
      );
      if (signal?.aborted) return;
      setData(response);
    } catch (err) {
      if (err.code === 'CANCELLED' || signal?.aborted) return;
      setError(err.message || 'Unable to load attendees.');
    } finally {
      if (!signal?.aborted) setIsLoading(false);
    }
  }, [eventId, filters]);

  useEffect(() => {
    const controller = new AbortController();
    loadAttendees(controller.signal);
    return () => controller.abort();
  }, [loadAttendees]);

  const handleExportCsv = async () => {
    setIsExporting(true);
    setError('');
    try {
      const { blob, filename } = await exportAttendeesCsvRequest(eventId);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message || 'Unable to export CSV report.');
    } finally {
      setIsExporting(false);
    }
  };

  const stats = data?.stats;
  const attendees = data?.attendees || [];
  const pagination = data?.pagination || { page: 1, totalPages: 1, total: 0 };

  return (
    <DashboardLayout
      title={data?.event?.title ? `Attendees · ${data.event.title}` : 'Event Attendees'}
      subtitle="Live registration and attendance report"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/organizer/events"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to My Events</span>
        </Link>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            iconLeft={Download}
            disabled={isExporting}
            onClick={handleExportCsv}
          >
            {isExporting ? 'Exporting...' : 'Export CSV'}
          </Button>
          <Button to={`/organizer/events/${eventId}/attendance`} size="sm" iconLeft={QrCode}>
            Open QR Scanner
          </Button>
        </div>
      </div>

      {stats && (
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {[
            { label: 'Total Records', value: stats.totalRegistrations },
            { label: 'Confirmed', value: stats.confirmedRegistrations },
            { label: 'Checked In', value: stats.checkedInCount },
            { label: 'Pending', value: stats.pendingAttendance },
            { label: 'Attendance %', value: `${stats.attendancePercentage}%` },
          ].map((item) => (
            <div key={item.label} className="rounded-2xl border border-slate-200/80 bg-white p-4">
              <p className="text-[11px] font-medium text-slate-500">{item.label}</p>
              <p className="mt-1 font-[var(--font-display)] text-xl font-bold text-navy-900">
                {item.value}
              </p>
            </div>
          ))}
        </section>
      )}

      <div className="grid gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 sm:grid-cols-3">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            type="search"
            aria-label="Search attendees"
            placeholder="Search name, email, or reg. #"
            value={filters.search}
            onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value, page: 1 }))}
            className="w-full rounded-xl border border-slate-200 py-2 pr-3 pl-9 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>
        <select
          aria-label="Filter registration status"
          value={filters.registrationStatus}
          onChange={(e) => setFilters((prev) => ({ ...prev, registrationStatus: e.target.value, page: 1 }))}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
        >
          <option value="">All Registration Statuses</option>
          <option value="Confirmed">Confirmed</option>
          <option value="Cancelled">Cancelled</option>
        </select>
        <select
          aria-label="Filter attendance status"
          value={filters.attendanceStatus}
          onChange={(e) => setFilters((prev) => ({ ...prev, attendanceStatus: e.target.value, page: 1 }))}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
        >
          <option value="">All Attendance Statuses</option>
          <option value="Checked In">Checked In</option>
          <option value="Not Checked In">Not Checked In</option>
        </select>
      </div>

      {error && (
        <div role="alert" className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {isLoading ? (
        <LoadingState label="Loading attendees..." />
      ) : attendees.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No attendee records match the current filter.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white shadow-[var(--shadow-subtle)]">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-500">
                <th className="px-5 py-3">Student</th>
                <th className="px-4 py-3">Reg. Number</th>
                <th className="px-4 py-3">Registration</th>
                <th className="px-4 py-3">Attendance</th>
                <th className="px-4 py-3">Check-In Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {attendees.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/60">
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-navy-900">{row.student.fullName}</p>
                    <p className="text-xs text-slate-500">{row.student.email}</p>
                  </td>
                  <td className="px-4 py-3.5 font-[var(--font-mono)] text-xs text-indigo-700">
                    {row.registrationNumber}
                  </td>
                  <td className="px-4 py-3.5">
                    <RegistrationStatusBadge status={row.registrationStatus} />
                  </td>
                  <td className="px-4 py-3.5">
                    <AttendanceStatusBadge status={row.attendanceStatus} />
                  </td>
                  <td className="px-4 py-3.5 text-xs text-slate-600">
                    {row.checkedInAt ? formatEventDateTime(row.checkedInAt) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-slate-600">
          <span>
            Page {pagination.page} of {pagination.totalPages} ({pagination.total} records)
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
    </DashboardLayout>
  );
}
