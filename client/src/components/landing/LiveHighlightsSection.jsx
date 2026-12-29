import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Briefcase, CalendarDays, Megaphone } from 'lucide-react';
import { Container } from '../common/Container';
import { SectionHeading } from '../common/SectionHeading';
import { listPublicEventsRequest } from '../../services/eventService';
import { opportunityService } from '../../services/opportunityService';
import { announcementService } from '../../services/announcementService';
import { formatShortDate, PRIORITY_BADGE_STYLES } from '../../utils/platformConstants';

export function LiveHighlightsSection() {
  const [events, setEvents] = useState([]);
  const [opportunities, setOpportunities] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      listPublicEventsRequest({ limit: 2, sort: 'upcoming' }),
      opportunityService.listPublic({ limit: 2, sort: 'featured' }),
      announcementService.listPublic({ limit: 2 }),
    ]).then(([evRes, oppRes, annRes]) => {
      if (!active) return;
      if (evRes.status === 'fulfilled') setEvents(evRes.value?.events || []);
      if (oppRes.status === 'fulfilled') setOpportunities(oppRes.value?.opportunities || []);
      if (annRes.status === 'fulfilled') setAnnouncements(annRes.value?.announcements || []);
      setIsLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section id="discover" className="border-t border-slate-200/70 bg-white py-20">
      <Container>
        <SectionHeading
          eyebrow="Live Campus Feed"
          title="Explore What Is Happening Right Now"
          description="Live published events, admin-approved opportunities, and official campus announcements directly from the CampusConnect database."
        />

        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          <article className="flex flex-col rounded-2xl border border-slate-200/80 bg-slate-50/50 p-6">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-sm font-bold text-navy-900">
                <CalendarDays className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                Events
              </span>
              <Link to="/events" className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline">
                Browse <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            <div className="mt-4 flex-1 space-y-3">
              {!isLoaded ? (
                <div className="h-20 animate-pulse rounded-xl bg-slate-200/60" />
              ) : events.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-200 bg-white p-4 text-xs text-slate-500">
                  No upcoming events published yet. Organizers can publish events from the Organizer Hub.
                </p>
              ) : (
                events.map((ev) => (
                  <Link
                    key={ev.id}
                    to={`/events/${ev.slug}`}
                    className="block rounded-xl border border-slate-200/80 bg-white p-3.5 transition-colors hover:border-indigo-200"
                  >
                    <p className="text-xs font-bold text-navy-900">{ev.title}</p>
                    <p className="mt-1 text-[11px] text-slate-500">
                      {ev.category} · {formatShortDate(ev.startDate)}
                    </p>
                  </Link>
                ))
              )}
            </div>
          </article>

          <article className="flex flex-col rounded-2xl border border-slate-200/80 bg-slate-50/50 p-6">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-sm font-bold text-navy-900">
                <Briefcase className="h-4 w-4 text-violet-600" aria-hidden="true" />
                Opportunities
              </span>
              <Link to="/opportunities" className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline">
                Explore <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            <div className="mt-4 flex-1 space-y-3">
              {!isLoaded ? (
                <div className="h-20 animate-pulse rounded-xl bg-slate-200/60" />
              ) : opportunities.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-200 bg-white p-4 text-xs text-slate-500">
                  No approved opportunities live yet. Check back soon for internships and fellowships.
                </p>
              ) : (
                opportunities.map((opp) => (
                  <Link
                    key={opp.id}
                    to={`/opportunities/${opp.slug}`}
                    className="block rounded-xl border border-slate-200/80 bg-white p-3.5 transition-colors hover:border-indigo-200"
                  >
                    <p className="text-xs font-bold text-navy-900">{opp.title}</p>
                    <p className="mt-1 text-[11px] text-slate-500">
                      {opp.organization} · By {formatShortDate(opp.applicationDeadline)}
                    </p>
                  </Link>
                ))
              )}
            </div>
          </article>

          <article className="flex flex-col rounded-2xl border border-slate-200/80 bg-slate-50/50 p-6">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-sm font-bold text-navy-900">
                <Megaphone className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                Announcements
              </span>
              <Link to="/announcements" className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline">
                All notices <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            <div className="mt-4 flex-1 space-y-3">
              {!isLoaded ? (
                <div className="h-20 animate-pulse rounded-xl bg-slate-200/60" />
              ) : announcements.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-200 bg-white p-4 text-xs text-slate-500">
                  No official notices published yet. Important campus updates will appear here.
                </p>
              ) : (
                announcements.map((ann) => (
                  <Link
                    key={ann.id}
                    to={`/announcements/${ann.slug}`}
                    className="block rounded-xl border border-slate-200/80 bg-white p-3.5 transition-colors hover:border-indigo-200"
                  >
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${PRIORITY_BADGE_STYLES[ann.priority] || PRIORITY_BADGE_STYLES.Normal}`}
                      >
                        {ann.priority}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs font-bold text-navy-900">{ann.title}</p>
                  </Link>
                ))
              )}
            </div>
          </article>
        </div>
      </Container>
    </section>
  );
}
