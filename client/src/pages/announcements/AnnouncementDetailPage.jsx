import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CalendarDays, Megaphone } from 'lucide-react';
import { Container } from '../../components/common/Container';
import { Button } from '../../components/common/Button';
import { LoadingState } from '../../components/common/LoadingState';
import { announcementService } from '../../services/announcementService';
import { formatDateTime, PRIORITY_BADGE_STYLES } from '../../utils/platformConstants';

export function AnnouncementDetailPage() {
  const { slug } = useParams();
  const [announcement, setAnnouncement] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError('');
    announcementService
      .getBySlug(slug)
      .then((data) => {
        if (active) setAnnouncement(data);
      })
      .catch((err) => {
        if (active) setError(err?.message || 'Announcement not found.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (isLoading) {
    return (
      <section className="py-16">
        <Container size="narrow">
          <LoadingState label="Loading announcement..." />
        </Container>
      </section>
    );
  }

  if (error || !announcement) {
    return (
      <section className="py-16">
        <Container size="narrow">
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
            <AlertCircle className="mx-auto h-10 w-10 text-rose-500" aria-hidden="true" />
            <h1 className="mt-4 text-xl font-bold text-rose-900">Announcement Unavailable</h1>
            <p className="mt-2 text-sm text-rose-800">{error || 'Notice not found.'}</p>
            <Button to="/announcements" variant="secondary" className="mt-6" iconLeft={ArrowLeft}>
              Back to Announcements
            </Button>
          </div>
        </Container>
      </section>
    );
  }

  // Safely split content into plain text paragraphs — never inject raw HTML.
  const paragraphs = String(announcement.content || '')
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div className="bg-slate-50/70 py-10">
      <Container size="narrow">
        <Link
          to="/announcements"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-indigo-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Announcements
        </Link>

        <article className="mt-6 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[var(--shadow-card)] sm:p-10">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${PRIORITY_BADGE_STYLES[announcement.priority] || PRIORITY_BADGE_STYLES.Normal}`}
            >
              {announcement.priority}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
              {announcement.category}
            </span>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
              Audience: {announcement.audience}
            </span>
          </div>

          <h1 className="mt-4 font-[var(--font-display)] text-2xl font-extrabold tracking-[-0.03em] text-navy-900 sm:text-3xl">
            {announcement.title}
          </h1>

          <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-slate-500">
            <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
            Published {formatDateTime(announcement.publishedAt || announcement.createdAt)}
            {announcement.createdBy?.fullName ? ` · By ${announcement.createdBy.fullName}` : ''}
          </p>

          <div className="mt-6 space-y-4 border-t border-slate-100 pt-6 text-sm leading-7 text-slate-700">
            {paragraphs.map((para, index) => (
              <p key={index} className="whitespace-pre-line">
                {para}
              </p>
            ))}
          </div>

          {announcement.expiresAt && (
            <p className="mt-8 rounded-xl bg-slate-50 px-4 py-3 text-xs text-slate-500">
              This notice remains active until {formatDateTime(announcement.expiresAt)}.
            </p>
          )}
        </article>
      </Container>
    </div>
  );
}
