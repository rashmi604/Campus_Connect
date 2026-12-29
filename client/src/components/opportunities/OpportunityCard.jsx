import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Briefcase,
  CalendarClock,
  MapPin,
  Sparkles,
} from 'lucide-react';
import { formatShortDate } from '../../utils/platformConstants';
import { cn } from '../../utils/cn';

const getOrgInitials = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'CC';

export function OpportunityCard({
  opportunity,
  canSave = false,
  isSaving = false,
  onToggleSave,
}) {
  const skills = Array.isArray(opportunity.requiredSkills)
    ? opportunity.requiredSkills.slice(0, 3)
    : [];
  const extraSkills = Math.max(0, (opportunity.requiredSkills?.length || 0) - 3);

  return (
    <article className="group flex h-full flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[var(--shadow-subtle)] transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-[var(--shadow-card)]">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {opportunity.organizationLogo ? (
            <img
              src={opportunity.organizationLogo}
              alt={`${opportunity.organization} logo`}
              className="h-11 w-11 shrink-0 rounded-xl border border-slate-100 object-cover"
            />
          ) : (
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-900 via-indigo-600 to-violet-600 text-xs font-bold text-white">
              {getOrgInitials(opportunity.organization)}
            </span>
          )}
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-indigo-700">
              {opportunity.organization}
            </p>
            <h3 className="truncate text-base font-bold tracking-[-0.02em] text-navy-900 group-hover:text-indigo-700">
              {opportunity.title}
            </h3>
          </div>
        </div>

        {canSave && onToggleSave && (
          <button
            type="button"
            disabled={isSaving}
            onClick={() => onToggleSave(opportunity)}
            aria-label={
              opportunity.isSaved
                ? `Remove ${opportunity.title} from saved opportunities`
                : `Save ${opportunity.title}`
            }
            className={cn(
              'inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border transition-colors disabled:opacity-50',
              opportunity.isSaved
                ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
                : 'border-slate-200 bg-white text-slate-500 hover:border-indigo-200 hover:bg-indigo-50/40 hover:text-indigo-700',
            )}
          >
            {opportunity.isSaved ? (
              <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Bookmark className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
          <Briefcase className="h-3 w-3" aria-hidden="true" />
          {opportunity.category}
        </span>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
          {opportunity.mode}
        </span>
        {opportunity.featured && (
          <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2.5 py-0.5 text-[11px] font-semibold text-violet-700">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            Featured
          </span>
        )}
      </div>

      <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-slate-600">
        {opportunity.shortDescription || opportunity.description}
      </p>

      <dl className="mt-4 space-y-1.5 text-xs text-slate-500">
        <div className="flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
          <dd className="truncate">{opportunity.location || opportunity.mode}</dd>
        </div>
        <div className="flex items-center gap-1.5">
          <CalendarClock className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
          <dd>
            Apply by{' '}
            <span className="font-semibold text-navy-900">
              {formatShortDate(opportunity.applicationDeadline)}
            </span>
          </dd>
        </div>
      </dl>

      {skills.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {skills.map((skill) => (
            <span
              key={skill}
              className="rounded-lg bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600 ring-1 ring-inset ring-slate-200/70"
            >
              {skill}
            </span>
          ))}
          {extraSkills > 0 && (
            <span className="rounded-lg bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-500">
              +{extraSkills}
            </span>
          )}
        </div>
      )}

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <span className="truncate text-xs font-semibold text-navy-900">
          {opportunity.compensation || opportunity.opportunityType || 'Campus Listing'}
        </span>
        <Link
          to={`/opportunities/${opportunity.slug}`}
          className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-indigo-700 transition-colors hover:text-indigo-900"
        >
          <span>View Details</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
