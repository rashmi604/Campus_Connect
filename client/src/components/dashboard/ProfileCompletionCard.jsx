import { ArrowRight, CheckCircle2, CircleAlert } from 'lucide-react';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';

export function ProfileCompletionCard({ profileCompletion }) {
  const percentage = profileCompletion?.completionPercentage ?? 0;
  const completedFields = profileCompletion?.completedFields || [];
  const missingFields = profileCompletion?.missingFields || [];
  const suggestions = profileCompletion?.suggestions || [];

  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (Math.min(100, Math.max(0, percentage)) / 100) * circumference;

  return (
    <section
      aria-labelledby="profile-completion-heading"
      className="flex h-full flex-col rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[var(--shadow-card)]"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="profile-completion-heading" className="text-base font-bold tracking-[-0.02em] text-navy-900">
            Profile Completion
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {completedFields.length} of {completedFields.length + missingFields.length} fields
            completed
          </p>
        </div>
        <Badge tone={percentage === 100 ? 'success' : percentage >= 60 ? 'brand' : 'warning'}>
          {percentage === 100 ? 'Complete' : 'In Progress'}
        </Badge>
      </div>

      <div className="mt-6 flex items-center gap-5">
        <div className="relative h-24 w-24 shrink-0">
          <svg className="h-24 w-24 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
            <circle
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke="#eef2ff"
              strokeWidth="10"
            />
            <circle
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke={percentage === 100 ? '#10b981' : '#4f46e5'}
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-all duration-500 ease-out"
            />
          </svg>
          <span
            data-testid="completion-percentage"
            className="absolute inset-0 flex items-center justify-center font-[var(--font-display)] text-xl font-bold text-navy-900"
          >
            {percentage}%
          </span>
        </div>

        <div className="min-w-0 flex-1">
          {percentage === 100 ? (
            <div className="flex items-start gap-2 text-sm text-emerald-700">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p className="text-xs leading-relaxed">
                Your profile is 100% complete and ready for upcoming CampusConnect features.
              </p>
            </div>
          ) : (
            <ul className="space-y-1.5 text-xs text-slate-600">
              {suggestions.slice(0, 3).map((tip) => (
                <li key={tip} className="flex items-start gap-2">
                  <CircleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-500" aria-hidden="true" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {missingFields.length > 0 && (
        <div className="mt-5 border-t border-slate-100 pt-4">
          <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            Missing Fields
          </p>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {missingFields.map((field) => (
              <span
                key={field.key}
                className="rounded-lg border border-amber-200/80 bg-amber-50/70 px-2.5 py-1 text-[11px] font-medium text-amber-800"
              >
                {field.label}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="mt-auto pt-5">
        <Button
          to="/profile?edit=true"
          variant={percentage < 100 ? 'primary' : 'secondary'}
          size="sm"
          iconRight={ArrowRight}
          className="w-full"
        >
          Complete Profile
        </Button>
      </div>
    </section>
  );
}
