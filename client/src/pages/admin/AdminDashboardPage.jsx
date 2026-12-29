import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  Clock,
  GraduationCap,
  RefreshCw,
  ShieldCheck,
  Ticket,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { AdminStatCard } from '../../components/admin/AdminStatCard';
import { LoadingState } from '../../components/common/LoadingState';
import { Button } from '../../components/common/Button';
import { adminService } from '../../services/adminService';

export function AdminDashboardPage() {
  const [months, setMonths] = useState(6);
  const [kpis, setKpis] = useState(null);
  const [userAnalytics, setUserAnalytics] = useState(null);
  const [regAnalytics, setRegAnalytics] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const [overviewData, usersData, regsData] = await Promise.all([
        adminService.getOverview(),
        adminService.getUserAnalytics(months),
        adminService.getRegistrationAnalytics(months),
      ]);
      setKpis(overviewData);
      setUserAnalytics(usersData);
      setRegAnalytics(regsData);
    } catch (err) {
      setError(err?.message || 'Unable to load admin overview.');
    } finally {
      setIsLoading(false);
    }
  }, [months]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <AdminLayout
      title="Admin Overview"
      subtitle="Live MongoDB aggregations across CampusConnect"
      actions={
        <select
          aria-label="Analytics range"
          value={months}
          onChange={(e) => setMonths(Number(e.target.value))}
          className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700"
        >
          <option value={3}>Last 3 months</option>
          <option value={6}>Last 6 months</option>
          <option value={12}>Last 12 months</option>
        </select>
      }
    >
      {isLoading ? (
        <LoadingState label="Computing live platform metrics..." />
      ) : error ? (
        <div
          role="alert"
          className="flex flex-col items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-900 sm:flex-row sm:items-center sm:justify-between"
        >
          <span className="inline-flex items-center gap-2 text-sm">
            <AlertCircle className="h-4 w-4 text-rose-600" aria-hidden="true" />
            {error}
          </span>
          <Button size="sm" variant="secondary" iconLeft={RefreshCw} onClick={loadData}>
            Retry
          </Button>
        </div>
      ) : (
        <>
          <section aria-label="Platform KPIs" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <AdminStatCard
              label="Total Users"
              value={kpis?.totalUsers ?? 0}
              helper={`${kpis?.suspendedUsers ?? 0} suspended`}
              icon={Users}
              tone="indigo"
            />
            <AdminStatCard
              label="Total Students"
              value={kpis?.totalStudents ?? 0}
              helper="Registered student accounts"
              icon={GraduationCap}
              tone="violet"
            />
            <AdminStatCard
              label="Total Organizers"
              value={kpis?.totalOrganizers ?? 0}
              helper={`${kpis?.totalAdmins ?? 0} admins`}
              icon={ShieldCheck}
              tone="indigo"
            />
            <AdminStatCard
              label="Total Events"
              value={kpis?.totalEvents ?? 0}
              helper={`${kpis?.draftEvents ?? 0} drafts · ${kpis?.cancelledEvents ?? 0} cancelled`}
              icon={CalendarDays}
              tone="emerald"
            />
            <AdminStatCard
              label="Published Events"
              value={kpis?.publishedEvents ?? 0}
              helper="Live in public feed"
              icon={CheckCircle2}
              tone="emerald"
            />
            <AdminStatCard
              label="Total Registrations"
              value={kpis?.totalRegistrations ?? 0}
              helper={`${kpis?.attendanceRate ?? 0}% checked-in rate`}
              icon={Ticket}
              tone="violet"
            />
            <AdminStatCard
              label="Total Opportunities"
              value={kpis?.totalOpportunities ?? 0}
              helper={`${kpis?.approvedOpportunities ?? 0} approved`}
              icon={Briefcase}
              tone="indigo"
            />
            <AdminStatCard
              label="Pending Moderation"
              value={kpis?.pendingModeration ?? 0}
              helper="Awaiting admin decision"
              icon={Clock}
              tone={kpis?.pendingModeration > 0 ? 'amber' : 'emerald'}
            />
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            <article className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[var(--shadow-subtle)]">
              <h2 className="text-sm font-bold text-navy-900">Monthly User Growth</h2>
              <p className="mt-0.5 text-xs text-slate-500">New accounts created over the selected period</p>
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={userAnalytics?.monthlyGrowth || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="count"
                      name="Users"
                      stroke="#4f46e5"
                      fill="#e0e7ff"
                      strokeWidth={2}
                      dot={{ r: 4, fill: '#4f46e5' }}
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </article>

            <article className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[var(--shadow-subtle)]">
              <h2 className="text-sm font-bold text-navy-900">Event Registration Trends</h2>
              <p className="mt-0.5 text-xs text-slate-500">Monthly confirmed and historical registrations</p>
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={regAnalytics?.monthlyRegistrations || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                    <Tooltip />
                    <Bar
                      dataKey="count"
                      name="Registrations"
                      fill="#7c3aed"
                      radius={[6, 6, 0, 0]}
                      isAnimationActive={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </article>
          </div>
        </>
      )}
    </AdminLayout>
  );
}
