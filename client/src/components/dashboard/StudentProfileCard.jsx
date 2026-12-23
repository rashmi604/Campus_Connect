import {
  BookOpen,
  Building2,
  ExternalLink,
  Globe,
  GraduationCap,
  Pencil,
} from 'lucide-react';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { getInitials } from '../../utils/studentValidation';

export function StudentProfileCard({ student }) {
  const initials = getInitials(student?.fullName);
  const skills = student?.skills || [];
  const interests = student?.interests || [];

  const socialLinks = [
    { label: 'LinkedIn', url: student?.linkedinUrl },
    { label: 'GitHub', url: student?.githubUrl },
    { label: 'Portfolio', url: student?.portfolioUrl },
  ].filter((item) => Boolean(item.url));

  return (
    <section
      aria-labelledby="profile-overview-heading"
      className="flex h-full flex-col rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[var(--shadow-card)]"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
        <div className="flex min-w-0 items-center gap-4">
          {student?.profileImage ? (
            <img
              src={student.profileImage}
              alt={student.fullName || 'Student avatar'}
              className="h-14 w-14 shrink-0 rounded-2xl object-cover ring-1 ring-slate-200"
            />
          ) : (
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-900 via-indigo-600 to-violet-600 font-[var(--font-display)] text-lg font-bold text-white shadow-[var(--shadow-brand)]">
              {initials}
            </div>
          )}

          <div className="min-w-0">
            <h2
              id="profile-overview-heading"
              className="truncate text-lg font-bold tracking-[-0.02em] text-navy-900"
            >
              {student?.fullName}
            </h2>
            <p className="truncate text-xs text-slate-500">{student?.email}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <Badge tone="brand" className="capitalize">
                {student?.role || 'student'}
              </Badge>
              <Badge
                tone={student?.accountStatus === 'active' ? 'success' : 'danger'}
                className="capitalize"
              >
                {student?.accountStatus || 'active'}
              </Badge>
            </div>
          </div>
        </div>

        <Button to="/profile?edit=true" variant="secondary" size="sm" iconLeft={Pencil}>
          Edit
        </Button>
      </div>

      <dl className="mt-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-100 bg-slate-50/75 p-3">
          <dt className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
            <Building2 className="h-3.5 w-3.5 text-indigo-500" aria-hidden="true" />
            <span>College</span>
          </dt>
          <dd className="mt-1 truncate text-xs font-semibold text-navy-900" title={student?.college}>
            {student?.college || 'Not added'}
          </dd>
        </div>

        <div className="rounded-xl border border-slate-100 bg-slate-50/75 p-3">
          <dt className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
            <BookOpen className="h-3.5 w-3.5 text-indigo-500" aria-hidden="true" />
            <span>Course</span>
          </dt>
          <dd className="mt-1 truncate text-xs font-semibold text-navy-900" title={student?.course}>
            {student?.course || 'Not added'}
          </dd>
        </div>

        <div className="rounded-xl border border-slate-100 bg-slate-50/75 p-3">
          <dt className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
            <GraduationCap className="h-3.5 w-3.5 text-indigo-500" aria-hidden="true" />
            <span>Year</span>
          </dt>
          <dd className="mt-1 text-xs font-semibold text-navy-900">
            {student?.yearOfStudy || 'Not added'}
          </dd>
        </div>
      </dl>

      <div className="mt-5">
        <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">Bio</p>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
          {student?.bio || 'Add a short introduction in your profile to share your goals and focus areas.'}
        </p>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            Skills ({skills.length})
          </p>
          {skills.length > 0 ? (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {skills.map((skill) => (
                <span
                  key={skill}
                  className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700 ring-1 ring-inset ring-indigo-100"
                >
                  {skill}
                </span>
              ))}
            </div>
          ) : (
            <p className="mt-1.5 text-xs text-slate-400">No skills added yet.</p>
          )}
        </div>

        <div>
          <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            Interests ({interests.length})
          </p>
          {interests.length > 0 ? (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {interests.map((interest) => (
                <span
                  key={interest}
                  className="rounded-lg bg-violet-50 px-2.5 py-1 text-xs font-medium text-violet-700 ring-1 ring-inset ring-violet-100"
                >
                  {interest}
                </span>
              ))}
            </div>
          ) : (
            <p className="mt-1.5 text-xs text-slate-400">No interests added yet.</p>
          )}
        </div>
      </div>

      {socialLinks.length > 0 && (
        <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
          {socialLinks.map((link) => (
            <a
              key={link.label}
              href={link.url}
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
            >
              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{link.label}</span>
              <ExternalLink className="h-3 w-3 opacity-60" aria-hidden="true" />
            </a>
          ))}
        </div>
      )}
    </section>
  );
}
