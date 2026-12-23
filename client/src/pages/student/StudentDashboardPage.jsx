import {
  AlertCircle,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  Code2,
  Heart,
  RefreshCw,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { WelcomeBanner } from '../../components/dashboard/WelcomeBanner';
import { ProfileCompletionCard } from '../../components/dashboard/ProfileCompletionCard';
import { StudentProfileCard } from '../../components/dashboard/StudentProfileCard';
import { QuickActionCard } from '../../components/dashboard/QuickActionCard';
import { DashboardEmptyState } from '../../components/dashboard/DashboardEmptyState';
import { LoadingState } from '../../components/common/LoadingState';
import { Button } from '../../components/common/Button';
import { useStudentDashboard } from '../../hooks/useStudentDashboard';
import { formatDisplayDate, UPCOMING_STUDENT_MODULES } from '../../utils/studentValidation';

const UPCOMING_ICON_MAP = {
  CalendarDays,
  Code2,
  Wrench,
  Briefcase,
};

export function StudentDashboardPage() {
  const { dashboard, isLoading, error, refresh } = useStudentDashboard();

  const student = dashboard?.student;
  const profileCompletion = dashboard?.profileCompletion;
  const overview = dashboard?.overview;

  const statItems = [
    {
      label: 'Profile Completion',
      value: `${overview?.completionPercentage ?? 0}%`,
      helper: 'Calculated from your profile record',
      icon: CheckCircle2,
      accent: 'bg-indigo-50 text-indigo-700',
    },
    {
      label: 'Skills Added',
      value: String(overview?.totalSkills ?? 0),
      helper: 'Up to 15 unique skills',
      icon: Sparkles,
      accent: 'bg-violet-50 text-violet-700',
    },
    {
      label: 'Interests Added',
      value: String(overview?.totalInterests ?? 0),
      helper: 'Up to 15 unique interests',
      icon: Heart,
      accent: 'bg-rose-50 text-rose-600',
    },
    {
      label: 'Account Status',
      value: overview?.accountStatus ? overview.accountStatus : 'active',
      helper: `Joined ${formatDisplayDate(overview?.createdAt)}`,
      icon: CalendarDays,
      accent: 'bg-emerald-50 text-emerald-700',
      capitalize: true,
    },
  ];

  return (
    <DashboardLayout
      title="Dashboard Overview"
      subtitle="Manage your student identity and track profile readiness"
    >
      {isLoading ? (
        <LoadingState
          label="Loading your student dashboard..."
          description="Fetching your latest profile data from the server"
        />
      ) : error ? (
        <div
          role="alert"
          className="flex flex-col items-start gap-4 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-900 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-bold">Could not load dashboard</h2>
              <p className="mt-1 text-xs text-rose-800">{error}</p>
            </div>
          </div>
          <Button variant="secondary" size="sm" iconLeft={RefreshCw} onClick={refresh}>
            Retry
          </Button>
        </div>
      ) : (
        <>
          <WelcomeBanner
            studentName={student?.fullName}
            completionPercentage={overview?.completionPercentage ?? 0}
          />

          <section aria-label="Account summary metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {statItems.map((item) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.label}
                  className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[var(--shadow-subtle)]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-medium text-slate-500">{item.label}</p>
                    <span
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg ${item.accent}`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>
                  <p
                    className={`mt-3 font-[var(--font-display)] text-2xl font-bold tracking-[-0.03em] text-navy-900 ${item.capitalize ? 'capitalize' : ''}`}
                  >
                    {item.value}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-400">{item.helper}</p>
                </article>
              );
            })}
          </section>

          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <ProfileCompletionCard profileCompletion={profileCompletion} />
            </div>
            <div className="lg:col-span-7">
              <StudentProfileCard student={student} />
            </div>
          </div>

          <QuickActionCard />

          <section
            aria-labelledby="upcoming-modules-heading"
            className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[var(--shadow-card)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2
                  id="upcoming-modules-heading"
                  className="text-base font-bold tracking-[-0.02em] text-navy-900"
                >
                  CampusConnect Roadmap Preview
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  These modules are planned next and do not display live data yet.
                </p>
              </div>
              <span className="rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-semibold text-indigo-700">
                Upcoming Modules
              </span>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {UPCOMING_STUDENT_MODULES.map((mod) => (
                <DashboardEmptyState
                  key={mod.id}
                  icon={UPCOMING_ICON_MAP[mod.icon]}
                  title={mod.title}
                  description={mod.description}
                  badge="Coming Soon"
                />
              ))}
            </div>
          </section>

          <p className="text-right text-[11px] text-slate-400">
            Last profile update: {formatDisplayDate(overview?.profileUpdatedAt || overview?.createdAt)}
          </p>
        </>
      )}
    </DashboardLayout>
  );
}
