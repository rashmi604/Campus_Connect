import { BookOpen, Building2, GraduationCap, Pencil, X } from 'lucide-react';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { getInitials } from '../../utils/studentValidation';

export function ProfileHeader({
  profile,
  completionPercentage = 0,
  isEditing,
  onToggleEdit,
}) {
  const initials = getInitials(profile?.fullName);

  return (
    <section className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-[var(--shadow-card)]">
      <div className="surface-gradient-brand relative h-24 sm:h-28">
        <div className="bg-grid-dark mask-radial-fade pointer-events-none absolute inset-0" aria-hidden="true" />
      </div>

      <div className="px-6 pb-6 sm:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:gap-4">
            <div className="relative z-10 -mt-11 shrink-0">
              {profile?.profileImage ? (
                <img
                  src={profile.profileImage}
                  alt={profile.fullName || 'Student avatar'}
                  className="h-22 w-22 rounded-2xl border-4 border-white object-cover shadow-md"
                />
              ) : (
                <div className="flex h-22 w-22 items-center justify-center rounded-2xl border-4 border-white bg-gradient-to-br from-indigo-900 via-indigo-600 to-violet-600 font-[var(--font-display)] text-2xl font-bold text-white shadow-md">
                  {initials}
                </div>
              )}
            </div>

            <div className="pt-1 sm:pt-3 sm:pb-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-bold tracking-[-0.025em] text-navy-900 sm:text-2xl">
                  {profile?.fullName || 'Student Profile'}
                </h2>
                <Badge tone={completionPercentage === 100 ? 'success' : 'brand'}>
                  {completionPercentage}% Complete
                </Badge>
              </div>
              <p className="mt-0.5 text-sm text-slate-500">{profile?.email}</p>
            </div>
          </div>

          <div className="sm:pb-0.5">
            <Button
              variant={isEditing ? 'secondary' : 'primary'}
              size="sm"
              iconLeft={isEditing ? X : Pencil}
              onClick={onToggleEdit}
            >
              {isEditing ? 'Cancel Editing' : 'Edit Profile'}
            </Button>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 border-t border-slate-100 pt-4 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <Building2 className="h-3.5 w-3.5 text-indigo-500" aria-hidden="true" />
            <span>{profile?.college || 'College not set'}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <BookOpen className="h-3.5 w-3.5 text-indigo-500" aria-hidden="true" />
            <span>{profile?.course || 'Course not set'}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <GraduationCap className="h-3.5 w-3.5 text-indigo-500" aria-hidden="true" />
            <span>{profile?.yearOfStudy || 'Year not set'}</span>
          </span>
        </div>
      </div>
    </section>
  );
}
