import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { CheckCircle2, ShieldCheck } from 'lucide-react';
import { BrandMark } from '../common/BrandMark';
import { Container } from '../common/Container';

const SECURITY_HIGHLIGHTS = [
  'Short-lived JWT access tokens kept strictly in memory',
  'Rotating HTTP-only refresh cookies with reuse detection',
  'Role-based authorization enforced on every protected API',
];

export function AuthLayout({
  title,
  subtitle,
  children,
  footer = null,
  wide = false,
}) {
  return (
    <section className="relative overflow-hidden bg-slate-50/70 py-12 sm:py-16 lg:py-20">
      <div
        className="bg-grid-subtle mask-radial-fade pointer-events-none absolute inset-0"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -top-24 right-[-6rem] h-80 w-80 rounded-full bg-violet-100/70 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute bottom-[-4rem] left-[-6rem] h-72 w-72 rounded-full bg-indigo-100/70 blur-3xl"
        aria-hidden="true"
      />

      <Container className="relative z-10">
        <div className="mx-auto grid max-w-5xl items-stretch overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-[var(--shadow-window)] lg:grid-cols-12">
          <div className="surface-gradient-brand relative hidden flex-col justify-between p-10 text-white lg:col-span-5 lg:flex">
            <div className="bg-grid-dark mask-radial-fade pointer-events-none absolute inset-0" aria-hidden="true" />

            <div className="relative z-10">
              <Link to="/" aria-label="CampusConnect Home" className="inline-block rounded-lg">
                <BrandMark inverted />
              </Link>

              <div className="mt-10 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-indigo-100 ring-1 ring-inset ring-white/15">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Protected Campus Identity</span>
              </div>

              <h2 className="mt-5 text-3xl font-bold tracking-[-0.03em] text-white">
                One account for every campus opportunity.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-indigo-100/85">
                Sign in securely to prepare your CampusConnect profile. Upcoming modules will unlock
                personalized event discovery, registrations, and club communities.
              </p>
            </div>

            <ul className="relative z-10 mt-10 space-y-3 border-t border-white/15 pt-6 text-xs text-indigo-100/90">
              {SECURITY_HIGHLIGHTS.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-violet-300" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col justify-center p-6 sm:p-10 lg:col-span-7"
          >
            <div className={wide ? 'w-full' : 'mx-auto w-full max-w-md'}>
              <div className="mb-6 lg:hidden">
                <Link to="/" aria-label="CampusConnect Home" className="inline-block rounded-lg">
                  <BrandMark size="sm" />
                </Link>
              </div>

              <h1 className="text-2xl font-bold tracking-[-0.03em] text-navy-900 sm:text-[1.75rem]">
                {title}
              </h1>
              {subtitle && (
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{subtitle}</p>
              )}

              <div className="mt-7">{children}</div>

              {footer && (
                <div className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-600">
                  {footer}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </Container>
    </section>
  );
}
