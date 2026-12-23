import { Github, Globe, Linkedin } from 'lucide-react';
import { InputField } from '../auth/InputField';

export function SocialLinksForm({ values, errors, onChange, disabled = false }) {
  return (
    <section
      aria-labelledby="social-links-heading"
      className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[var(--shadow-card)]"
    >
      <div className="border-b border-slate-100 pb-4">
        <h2 id="social-links-heading" className="text-base font-bold tracking-[-0.02em] text-navy-900">
          Professional Links
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Optional HTTPS links to help organizers and peers learn about your work.
        </p>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-3">
        <InputField
          id="profile-linkedinUrl"
          name="linkedinUrl"
          type="url"
          label="LinkedIn URL"
          placeholder="https://linkedin.com/in/username"
          icon={Linkedin}
          value={values.linkedinUrl}
          onChange={onChange}
          error={errors.linkedinUrl}
          hint="Must start with https://"
          disabled={disabled}
        />

        <InputField
          id="profile-githubUrl"
          name="githubUrl"
          type="url"
          label="GitHub URL"
          placeholder="https://github.com/username"
          icon={Github}
          value={values.githubUrl}
          onChange={onChange}
          error={errors.githubUrl}
          hint="Must start with https://"
          disabled={disabled}
        />

        <InputField
          id="profile-portfolioUrl"
          name="portfolioUrl"
          type="url"
          label="Portfolio URL"
          placeholder="https://yourportfolio.com"
          icon={Globe}
          value={values.portfolioUrl}
          onChange={onChange}
          error={errors.portfolioUrl}
          hint="Must start with https://"
          disabled={disabled}
        />
      </div>
    </section>
  );
}
