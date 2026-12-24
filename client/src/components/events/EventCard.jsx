import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays, MapPin, Users, Video } from 'lucide-react';
import { Badge } from '../common/Badge';
import { formatEventDate, getCategoryGradient } from '../../utils/eventConstants';

export function EventCard({ event }) {
  const isFull = event.remainingSeats <= 0;
  const deadlinePassed = new Date(event.registrationDeadline) <= new Date();

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[var(--shadow-card)] transition-all duration-300 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-[var(--shadow-card-hover)]">
      <div className="relative h-44 w-full overflow-hidden">
        {event.bannerImage ? (
          <img
            src={event.bannerImage}
            alt={event.title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div
            className={`relative flex h-full w-full flex-col justify-between bg-gradient-to-br p-4 text-white ${getCategoryGradient(event.category)}`}
          >
            <div className="bg-grid-dark mask-radial-fade pointer-events-none absolute inset-0" aria-hidden="true" />
            <span className="relative z-10 inline-flex w-fit rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-xs">
              {event.category}
            </span>
            <p className="relative z-10 font-[var(--font-display)] text-lg font-bold tracking-[-0.02em] line-clamp-2 opacity-95">
              {event.title}
            </p>
          </div>
        )}

        {event.bannerImage && (
          <div className="absolute top-3 left-3">
            <span className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-navy-900 shadow-xs backdrop-blur-xs">
              {event.category}
            </span>
          </div>
        )}

        <div className="absolute top-3 right-3">
          <Badge tone={event.isRegistrationOpen ? 'success' : isFull ? 'danger' : 'neutral'}>
            {event.isRegistrationOpen
              ? `${event.remainingSeats} left`
              : isFull
                ? 'Full'
                : deadlinePassed
                  ? 'Closed'
                  : event.status}
          </Badge>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-2 text-xs font-medium text-indigo-700">
          <CalendarDays className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{formatEventDate(event.startDate)}</span>
        </div>

        <h3 className="mt-2 line-clamp-2 text-base font-bold tracking-[-0.02em] text-navy-900 group-hover:text-indigo-700">
          {event.title}
        </h3>

        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
          {event.shortDescription}
        </p>

        <div className="mt-4 space-y-1.5 text-xs text-slate-500">
          <div className="flex items-center gap-1.5">
            {event.eventMode === 'Online' ? (
              <Video className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
            ) : (
              <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
            )}
            <span className="truncate">
              {event.eventMode}
              {event.venue ? ` · ${event.venue}` : ''}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
            <span>
              {event.registeredCount} / {event.capacity} registered · Deadline{' '}
              {formatEventDate(event.registrationDeadline)}
            </span>
          </div>
        </div>

        <div className="mt-auto pt-5">
          <Link
            to={`/events/${event.slug}`}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-navy-900 transition-colors hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
          >
            <span>View Details</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
