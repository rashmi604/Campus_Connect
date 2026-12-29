import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Bell,
  Bookmark,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  Heart,
  Megaphone,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { WelcomeBanner } from '../../components/dashboard/WelcomeBanner';
import { ProfileCompletionCard } from '../../components/dashboard/ProfileCompletionCard';
import { StudentProfileCard } from '../../components/dashboard/StudentProfileCard';
import { QuickActionCard } from '../../components/dashboard/QuickActionCard';
import { LoadingState } from '../../components/common/LoadingState';
import { Button } from '../../components/common/Button';
import { useStudentDashboard } from '../../hooks/useStudentDashboard';
import { formatDisplayDate } from '../../utils/studentValidation';
import { formatShortDate, PRIORITY_BADGE_STYLES } from '../../utils/platformConstants';

export function StudentDashboardPage() {
  const { dashboard, isLoading, error, refresh } = useStudentDashboard();

  const student = dashboard?.student;
  const profileCompletion = dashboard?.profileCompletion;
  const overview = dashboard?.overview;
  const upcomingEvents = dashboard?.upcomingEvents || [];
  const recommendedOpportunities = dashboard?.recommendedOpportunities || [];
  const recentAnnouncements = dashboard?.recentAnnouncements || [];

  const statItems = [
    {
      label: 'Profile Completion',
      value: `${overview?.completionPercentage ?? 0}%`,
      helper: 'Calculated from your profile record',
      icon: CheckCircle2,
      accent: 'bg-indigo-50 text-indigo-700',
    },
    {
      label: 'Upcoming Events',
      value: String(overview?.upcomingEventsCount ?? 0),
      helper: 'Confirmed event registrations',
      icon: CalendarDays,
      accent: 'bg-violet-50 text-violet-700',
    },
    {
      label: 'Saved Opportunities',
      value: String(overview?.savedOpportunitiesCount ?? 0),
      helper: 'Bookmarked internships & programs',
      icon: Bookmark,
      accent: 'bg-emerald-50 text-emerald-700',
    },
    {
      label: 'Unread Notifications',
      value: String(overview?.unreadNotificationsCount ?? 0),
      helper: `${overview?.totalSkills ?? 0} skills · ${overview?.totalInterests ?? 0} interests`,
      icon: Bell,
      accent: 'bg-amber-50 text-amber-700',
    },
  ];

  return (
    <DashboardLayout
      title="Dashboard Overview"
      subtitle="Manage your student identity, registrations, saved items, and campus updates"
    >
      {isLoading ? (
        <LoadingState
          label="Loading your student dashboard..."
          description="Fetching your latest profile and campus activity from the server"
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
                  <p className="mt-3 font-[var(--font-display)] text-2xl font-bold tracking-[-0.03em] text-navy-900">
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
            aria-label="Live campus activity feeds"
            className="grid gap-6 lg:grid-cols-3"
          >
            {/* Upcoming Registered Events */}
            <article className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[var(--shadow-subtle)]">
              <div className="flex items-center justify-between gap-2">
                <h2 className="inline-flex items-center gap-2 text-sm font-bold text-navy-900">
                  <CalendarDays className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                  Upcoming Registered Events
                </h2>
                <Link to="/my-events" className="text-xs font-semibold text-indigo-700 hover:underline">
                  View all
                </Link>
              </div>
              {upcomingEvents.length === 0 ? (
                <div className="mt-4 flex flex-1 flex-col items-start justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-4">
                  <p className="text-xs text-slate-500">No upcoming event registrations yet.</p>
                  <Link
                    to="/events"
                    className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline"
                  >
                    Browse events <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              ) : (
                <ul className="mt-4 space-y-2.5">
                  {upcomingEvents.map((reg) => (
                    <li key={reg.registrationId} className="rounded-xl border border-slate-100 bg-slate-50/60 p-3">
                      <Link
                        to={`/my-events/${reg.registrationId}/ticket`}
                        className="text-xs font-bold text-navy-900 hover:text-indigo-700"
                      >
                        {reg.event.title}
                      </Link>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {formatShortDate(reg.event.startDate)} · {reg.event.eventMode}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </article>

            {/* Recommended Opportunities */}
            <article className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[var(--shadow-subtle)]">
              <div className="flex items-center justify-between gap-2">
                <h2 className="inline-flex items-center gap-2 text-sm font-bold text-navy-900">
                  <Briefcase className="h-4 w-4 text-violet-600" aria-hidden="true" />
                  Recommended Opportunities
                </h2>
                <Link to="/opportunities" className="text-xs font-semibold text-indigo-700 hover:underline">
                  Explore
                </Link>
              </div>
              {recommendedOpportunities.length === 0 ? (
                <div className="mt-4 flex flex-1 flex-col items-start justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-4">
                  <p className="text-xs text-slate-500">No approved opportunities live right now.</p>
                  <Link
                    to="/opportunities/saved"
                    className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline"
                  >
                    Saved bookmarks <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              ) : (
                <ul className="mt-4 space-y-2.5">
                  {recommendedOpportunities.map((opp) => (
                    <li key={opp.id} className="rounded-xl border border-slate-100 bg-slate-50/60 p-3">
                      <Link
                        to={`/opportunities/${opp.slug}`}
                        className="text-xs font-bold text-navy-900 hover:text-indigo-700"
                      >
                        {opp.title}
                      </Link>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {opp.organization} · By {formatShortDate(opp.applicationDeadline)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </article>

            {/* Recent Campus Announcements */}
            <article className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[var(--shadow-subtle)]">
              <div className="flex items-center justify-between gap-2">
                <h2 className="inline-flex items-center gap-2 text-sm font-bold text-navy-900">
                  <Megaphone className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  Recent Announcements
                </h2>
                <Link to="/announcements" className="text-xs font-semibold text-indigo-700 hover:underline">
                  All notices
                </Link>
              </div>
              {recentAnnouncements.length === 0 ? (
                <div className="mt-4 flex flex-1 flex-col items-start justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-4">
                  <p className="text-xs text-slate-500">No announcements published yet.</p>
                </div>
              ) : (
                <ul className="mt-4 space-y-2.5">
                  {recentAnnouncements.map((item) => (
                    <li key={item.id} className="rounded-xl border border-slate-100 bg-slate-50/60 p-3">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${PRIORITY_BADGE_STYLES[item.priority] || PRIORITY_BADGE_STYLES.Normal}`}
                        >
                          {item.priority}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {formatShortDate(item.publishedAt)}
                        </span>
                      </div>
                      <Link
                        to={`/announcements/${item.slug}`}
                        className="mt-1 block text-xs font-bold text-navy-900 hover:text-indigo-700"
                      >
                        {item.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </article>
          </section>

          <p className="flex items-center justify-end gap-3 text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1">
              <Sparkles className="h-3 w-3" aria-hidden="true" /> {overview?.totalSkills ?? 0} skills
            </span>
            <span className="inline-flex items-center gap-1">
              <Heart className="h-3 w-3" aria-hidden="true" /> {overview?.totalInterests ?? 0} interests
            </span>
            <span>
              Last profile update: {formatDisplayDate(overview?.profileUpdatedAt || overview?.createdAt)}
            </span>
          </p>
        </>
      )}
    </DashboardLayout>
  );
}
