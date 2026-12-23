import { BookOpen, Building2, GraduationCap, Mail, User } from 'lucide-react';
import { InputField } from '../auth/InputField';
import { YEAR_OF_STUDY_OPTIONS } from '../../utils/authValidation';
import { MAX_BIO_LENGTH } from '../../utils/studentValidation';
import { cn } from '../../utils/cn';

export function ProfileInformationForm({
  values,
  email,
  errors,
  onChange,
  disabled = false,
}) {
  const bioLength = (values.bio || '').length;
  const isBioOverLimit = bioLength > MAX_BIO_LENGTH;

  return (
    <section
      aria-labelledby="personal-info-heading"
      className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[var(--shadow-card)]"
    >
      <div className="border-b border-slate-100 pb-4">
        <h2
          id="personal-info-heading"
          className="text-base font-bold tracking-[-0.02em] text-navy-900"
        >
          Personal Information
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Keep your identity and academic details accurate. Email address is read-only.
        </p>
      </div>

      <div className="mt-5 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <InputField
            id="profile-fullName"
            name="fullName"
            label="Full name"
            placeholder="Your full name"
            icon={User}
            value={values.fullName}
            onChange={onChange}
            error={errors.fullName}
            required
            disabled={disabled}
          />

          <InputField
            id="profile-email-readonly"
            name="email"
            type="email"
            label="Email address"
            icon={Mail}
            value={email || ''}
            onChange={() => {}}
            hint="Managed by your login credentials and cannot be changed here."
            disabled
          />
        </div>

        <InputField
          id="profile-college"
          name="college"
          label="College / University"
          placeholder="National Institute of Technology"
          icon={Building2}
          value={values.college}
          onChange={onChange}
          error={errors.college}
          required
          disabled={disabled}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <InputField
            id="profile-course"
            name="course"
            label="Course / Program"
            placeholder="B.Tech Computer Science"
            icon={BookOpen}
            value={values.course}
            onChange={onChange}
            error={errors.course}
            required
            disabled={disabled}
          />

          <InputField
            id="profile-yearOfStudy"
            name="yearOfStudy"
            label="Year of study"
            placeholder="Select year"
            icon={GraduationCap}
            options={YEAR_OF_STUDY_OPTIONS}
            value={values.yearOfStudy}
            onChange={onChange}
            error={errors.yearOfStudy}
            required
            disabled={disabled}
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="profile-bio" className="text-sm font-medium text-slate-700">
              Bio
            </label>
            <span
              className={cn(
                'font-[var(--font-mono)] text-[11px] font-medium',
                isBioOverLimit ? 'text-rose-600' : 'text-slate-400',
              )}
            >
              {bioLength} / {MAX_BIO_LENGTH}
            </span>
          </div>
          <textarea
            id="profile-bio"
            name="bio"
            rows={4}
            value={values.bio}
            onChange={onChange}
            disabled={disabled}
            placeholder="Tell peers and organizers about your focus, projects, or campus goals..."
            aria-invalid={Boolean(errors.bio)}
            aria-describedby={errors.bio ? 'profile-bio-error' : undefined}
            className={cn(
              'w-full resize-y rounded-xl border bg-white px-3.5 py-2.5 text-sm text-navy-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500',
              errors.bio
                ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/20'
                : 'border-slate-200 hover:border-slate-300 focus:border-indigo-500',
            )}
          />
          {errors.bio && (
            <p id="profile-bio-error" role="alert" className="text-xs font-medium text-rose-600">
              {errors.bio}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
