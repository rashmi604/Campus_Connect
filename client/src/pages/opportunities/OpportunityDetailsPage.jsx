import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  MapPin,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { Container } from '../../components/common/Container';
import { Button } from '../../components/common/Button';
import { LoadingState } from '../../components/common/LoadingState';
import { useAuth } from '../../hooks/useAuth';
import { opportunityService } from '../../services/opportunityService';
import { formatShortDate } from '../../utils/platformConstants';

const isSafeHttpsUrl = (url = '') => {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

export function OpportunityDetailsPage() {
  const { slug } = useParams();
  const { isAuthenticated, user } = useAuth();
  const isStudent = isAuthenticated && user?.role === 'student';

  const [opportunity, setOpportunity] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState('');

  const loadDetails = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await opportunityService.getDetails(slug);
      setOpportunity(data);
    } catch (err) {
      setError(err?.message || 'Opportunity not found.');
    } finally {
      setIsLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  const handleToggleSave = async () => {
    if (!opportunity || !isStudent) return;
    setIsSaving(true);
    setFeedback('');
    try {
      if (opportunity.isSaved) {
        await opportunityService.unsave(opportunity.id);
      } else {
        await opportunityService.save(opportunity.id);
      }
      setOpportunity((prev) => ({ ...prev, isSaved: !prev.isSaved }));
      setFeedback(
        opportunity.isSaved
          ? 'Removed from your saved opportunities.'
          : 'Saved to your bookmarks.',
      );
    } catch (err) {
      setError(err?.message || 'Could not update bookmark.');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <section className="py-16">
        <Container size="narrow">
          <LoadingState label="Loading opportunity details..." />
        </Container>
      </section>
    );
  }

  if (error || !opportunity) {
    return (
      <section className="py-16">
        <Container size="narrow">
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
            <AlertCircle className="mx-auto h-10 w-10 text-rose-500" aria-hidden="true" />
            <h1 className="mt-4 text-xl font-bold text-rose-900">Opportunity Unavailable</h1>
            <p className="mt-2 text-sm text-rose-800">{error || 'This listing could not be found.'}</p>
            <Button to="/opportunities" variant="secondary" className="mt-6" iconLeft={ArrowLeft}>
              Back to Opportunities
            </Button>
          </div>
        </Container>
      </section>
    );
  }

  const safeApplyUrl = isSafeHttpsUrl(opportunity.applicationUrl)
    ? opportunity.applicationUrl
    : null;

  return (
    <div className="bg-slate-50/70 py-10">
      <Container>
        <Link
          to="/opportunities"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 transition-colors hover:text-indigo-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Opportunities
        </Link>

        {feedback && (
          <div
            role="status"
            className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            {feedback}
          </div>
        )}

        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            <article className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[var(--shadow-card)]">
              {opportunity.bannerImage ? (
                <img
                  src={opportunity.bannerImage}
                  alt={opportunity.title}
                  className="h-56 w-full object-cover sm:h-64"
                />
              ) : (
                <div className="h-28 bg-gradient-to-r from-navy-900 via-indigo-700 to-violet-600" />
              )}

              <div className="p-6 sm:p-8">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                    <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
                    {opportunity.category}
                  </span>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                    {opportunity.mode}
                  </span>
                  {opportunity.featured && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      Featured
                    </span>
                  )}
                  {opportunity.isExpired && (
                    <span className="rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700">
                      Deadline Passed
                    </span>
                  )}
                </div>

                <p className="mt-4 text-sm font-semibold text-indigo-700">
                  {opportunity.organization}
                </p>
                <h1 className="mt-1 font-[var(--font-display)] text-2xl font-extrabold tracking-[-0.03em] text-navy-900 sm:text-3xl">
                  {opportunity.title}
                </h1>

                {opportunity.shortDescription && (
                  <p className="mt-3 text-base leading-relaxed text-slate-600">
                    {opportunity.shortDescription}
                  </p>
                )}

                <div className="mt-6 border-t border-slate-100 pt-6">
                  <h2 className="text-base font-bold text-navy-900">About This Opportunity</h2>
                  <p className="mt-3 whitespace-pre-line text-sm leading-7 text-slate-700">
                    {opportunity.description}
                  </p>
                </div>

                <div className="mt-6 border-t border-slate-100 pt-6">
                  <h2 className="text-base font-bold text-navy-900">Eligibility</h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-700">
                    {opportunity.eligibility || 'Open to all enrolled students.'}
                  </p>
                </div>

                {Array.isArray(opportunity.requiredSkills) && opportunity.requiredSkills.length > 0 && (
                  <div className="mt-6 border-t border-slate-100 pt-6">
                    <h2 className="text-base font-bold text-navy-900">Required Skills</h2>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {opportunity.requiredSkills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-lg bg-indigo-50/70 px-3 py-1 text-xs font-semibold text-indigo-800"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </article>
          </div>

          <aside className="space-y-4 lg:col-span-4">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[var(--shadow-card)]">
              <h2 className="text-sm font-bold tracking-wide text-slate-500 uppercase">
                Application Summary
              </h2>

              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex items-start gap-2.5">
                  <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" />
                  <div>
                    <dt className="text-xs text-slate-500">Application Deadline</dt>
                    <dd className="font-semibold text-navy-900">
                      {formatShortDate(opportunity.applicationDeadline)}
                    </dd>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" />
                  <div>
                    <dt className="text-xs text-slate-500">Location & Mode</dt>
                    <dd className="font-semibold text-navy-900">
                      {opportunity.location || opportunity.mode} ({opportunity.mode})
                    </dd>
                  </div>
                </div>
                {opportunity.compensation && (
                  <div className="flex items-start gap-2.5">
                    <Wallet className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" />
                    <div>
                      <dt className="text-xs text-slate-500">Compensation / Stipend</dt>
                      <dd className="font-semibold text-navy-900">{opportunity.compensation}</dd>
                    </div>
                  </div>
                )}
              </dl>

              <div className="mt-6 space-y-2.5">
                {safeApplyUrl && !opportunity.isExpired ? (
                  <a
                    href={safeApplyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-900 via-indigo-700 to-violet-600 px-5 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-95"
                  >
                    <span>Apply Externally</span>
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  </a>
                ) : (
                  <p className="rounded-xl bg-slate-100 px-4 py-3 text-center text-xs font-medium text-slate-600">
                    {opportunity.isExpired
                      ? 'Applications are closed for this opportunity.'
                      : 'Application link unavailable.'}
                  </p>
                )}

                {isStudent ? (
                  <Button
                    variant="secondary"
                    className="w-full"
                    disabled={isSaving}
                    iconLeft={opportunity.isSaved ? BookmarkCheck : Bookmark}
                    onClick={handleToggleSave}
                  >
                    {opportunity.isSaved ? 'Saved in Bookmarks' : 'Save Opportunity'}
                  </Button>
                ) : !isAuthenticated ? (
                  <Button to="/login" variant="secondary" className="w-full" iconLeft={Bookmark}>
                    Sign in to Bookmark
                  </Button>
                ) : null}
              </div>

              <p className="mt-4 text-[11px] leading-relaxed text-slate-400">
                External links open on the organization&apos;s verified HTTPS portal in a new tab.
              </p>
            </div>
          </aside>
        </div>
      </Container>
    </div>
  );
}
