import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { Button } from '../../components/common/Button';
import { LoadingState } from '../../components/common/LoadingState';
import { adminService } from '../../services/adminService';

const CHART_COLORS = ['#4f46e5', '#7c3aed', '#0ea5e9', '#10b981', '#f59e0b', '#f43f5e', '#64748b'];

function ChartCard({ title, subtitle, children }) {
  return (
    <article className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[var(--shadow-subtle)]">
      <h2 className="text-sm font-bold text-navy-900">{title}</h2>
      <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
      <div className="mt-4 h-64 w-full">{children}</div>
    </article>
  );
}

export function AdminAnalyticsPage() {
  const [months, setMonths] = useState(6);
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const [users, events, registrations, attendance, opportunities] = await Promise.all([
        adminService.getUserAnalytics(months),
        adminService.getEventAnalytics(months),
        adminService.getRegistrationAnalytics(months),
        adminService.getAttendanceAnalytics(months),
        adminService.getOpportunityAnalytics(months),
      ]);
      setData({ users, events, registrations, attendance, opportunities });
    } catch (err) {
      setError(err?.message || 'Unable to load platform analytics.');
    } finally {
      setIsLoading(false);
    }
  }, [months]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const engagementSeries = (data?.users?.monthlyGrowth || []).map((row, idx) => ({
    month: row.month,
    users: row.count,
    registrations: data?.registrations?.monthlyRegistrations?.[idx]?.count || 0,
    checkIns: data?.attendance?.monthlyCheckIns?.[idx]?.count || 0,
  }));

  return (
    <AdminLayout
      title="Platform Analytics"
      subtitle="Aggregated directly from MongoDB collections"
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
        <LoadingState label="Running aggregation pipelines..." />
      ) : error ? (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-900">
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-rose-600" aria-hidden="true" />
            {error}
          </span>
          <Button size="sm" variant="secondary" iconLeft={RefreshCw} onClick={loadAnalytics}>
            Retry
          </Button>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <ChartCard title="1. Monthly User Growth" subtitle="Accounts registered per month">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.users.monthlyGrowth}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip />
                <Legend />
                <Area type="monotone" dataKey="count" name="New Users" stroke="#4f46e5" fill="#e0e7ff" strokeWidth={2} dot={{ r: 4, fill: '#4f46e5' }} isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="2. Monthly Event Creation" subtitle="Events authored per month">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.events.monthlyCreation}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="count" name="Events" fill="#6366f1" radius={[6, 6, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="3. Event Registration Trends" subtitle="Student seats reserved per month">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.registrations.monthlyRegistrations}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="count" name="Registrations" stroke="#7c3aed" strokeWidth={2.5} dot={{ r: 4 }} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="4. Attendance Check-In Trends" subtitle="Verified QR check-ins per month">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.attendance.monthlyCheckIns}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="count" name="Check-Ins" stroke="#10b981" strokeWidth={2.5} dot={{ r: 4 }} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="5. Opportunity Categories" subtitle="Listings distributed by category">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.opportunities.categoryDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip />
                <Bar dataKey="count" name="Listings" fill="#0ea5e9" radius={[6, 6, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="6. User Role Distribution" subtitle="Student, organizer, and admin accounts">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.users.roleDistribution}
                  dataKey="count"
                  nameKey="name"
                  outerRadius={88}
                  label
                >
                  {data.users.roleDistribution.map((entry, index) => (
                    <Cell key={entry.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="7. Event Category Distribution" subtitle="Events grouped by theme">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.events.categoryDistribution}
                  dataKey="count"
                  nameKey="name"
                  outerRadius={88}
                  label
                >
                  {data.events.categoryDistribution.map((entry, index) => (
                    <Cell key={entry.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="8. Monthly Platform Engagement" subtitle="Combined users, registrations, and check-ins">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={engagementSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="users" name="Users" stroke="#4f46e5" strokeWidth={2} dot={{ r: 3 }} isAnimationActive={false} />
                <Line type="monotone" dataKey="registrations" name="Registrations" stroke="#7c3aed" strokeWidth={2} dot={{ r: 3 }} isAnimationActive={false} />
                <Line type="monotone" dataKey="checkIns" name="Check-Ins" stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>
      )}
    </AdminLayout>
  );
}
