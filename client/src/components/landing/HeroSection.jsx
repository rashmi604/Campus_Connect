import { motion } from 'framer-motion';
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Compass,
  Sparkles,
  Users,
} from 'lucide-react';
import { Container } from '../common/Container';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';

const PREVIEW_CATEGORIES = ['Events', 'Hackathons', 'Workshops', 'Internships'];

const HERO_PREVIEW_ROWS = [
  {
    title: 'Sample: Campus Tech Symposium',
    meta: 'Technical Society · Planned feed item',
    pill: 'Event',
    tone: 'bg-indigo-50 text-indigo-700',
  },
  {
    title: 'Sample: 24-Hour Build Hackathon',
    meta: 'Coding Club · Planned feed item',
    pill: 'Hackathon',
    tone: 'bg-violet-50 text-violet-700',
  },
  {
    title: 'Sample: UI Systems Workshop',
    meta: 'Design Chapter · Planned feed item',
    pill: 'Workshop',
    tone: 'bg-slate-100 text-slate-700',
  },
];

export function HeroSection() {
  return (
    <section id="home" className="relative overflow-hidden bg-white pt-12 pb-20 sm:pt-16 sm:pb-24 lg:pt-20 lg:pb-28">
      <div
        className="bg-grid-subtle mask-radial-fade pointer-events-none absolute inset-0"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -top-32 right-[-6rem] h-[28rem] w-[28rem] rounded-full bg-violet-100/70 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute top-16 left-[-8rem] h-[24rem] w-[24rem] rounded-full bg-indigo-100/65 blur-3xl"
        aria-hidden="true"
      />

      <Container className="relative z-10">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-6">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            >
              <Badge tone="brand" icon={Sparkles}>
                Smart Campus Platform · Module 1 Foundation
              </Badge>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
              className="mt-6 text-4xl font-extrabold tracking-[-0.038em] text-navy-900 sm:text-5xl lg:text-[3.5rem] lg:leading-[1.06]"
            >
              Your Campus Life,{' '}
              <span className="text-gradient-brand">Connected.</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
              className="mt-6 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg"
            >
              Discover opportunities, explore campus events and stay connected with everything
              happening around your college.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center"
            >
              <Button href="#discover" size="lg" iconRight={ArrowRight}>
                Explore Platform
              </Button>
              <Button href="#opportunities" variant="secondary" size="lg">
                View Preview
              </Button>
            </motion.div>

            <motion.ul
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.28 }}
              className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-sm text-slate-500"
            >
              <li className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                <span>Modular MERN architecture</span>
              </li>
              <li className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                <span>Student, Organizer &amp; Admin ready</span>
              </li>
            </motion.ul>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.65, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6"
          >
            <div className="relative mx-auto max-w-xl lg:max-w-none">
              <div
                className="pointer-events-none absolute -inset-3 rounded-[2rem] bg-gradient-to-tr from-indigo-500/10 via-violet-500/10 to-transparent blur-xl"
                aria-hidden="true"
              />

              <div className="relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[var(--shadow-window)]">
                <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/90 px-4 py-3">
                  <div className="flex items-center gap-1.5" aria-hidden="true">
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                  </div>
                  <span className="rounded-md border border-slate-200/80 bg-white px-2.5 py-0.5 font-[var(--font-mono)] text-[11px] text-slate-500">
                    campusconnect · concept preview
                  </span>
                  <span className="h-2 w-8" aria-hidden="true" />
                </div>

                <div className="grid sm:grid-cols-12">
                  <aside className="hidden border-r border-slate-100 bg-slate-50/50 p-4 sm:col-span-4 sm:block">
                    <p className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                      Workspace Concept
                    </p>
                    <ul className="mt-3 space-y-1.5">
                      <li className="flex items-center gap-2 rounded-lg bg-indigo-50 px-2.5 py-2 text-xs font-semibold text-indigo-700">
                        <CalendarDays className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>Events Feed</span>
                      </li>
                      <li className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-600">
                        <Compass className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                        <span>Opportunities</span>
                      </li>
                      <li className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-600">
                        <Users className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                        <span>Communities</span>
                      </li>
                    </ul>

                    <div className="mt-6 rounded-xl border border-indigo-100 bg-indigo-50/60 p-3">
                      <p className="text-[11px] font-semibold text-indigo-900">Design Preview</p>
                      <p className="mt-1 text-[11px] leading-snug text-indigo-700/80">
                        Illustrative layout only. Live data connects in future modules.
                      </p>
                    </div>
                  </aside>

                  <div className="p-4 sm:col-span-8 sm:p-5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-medium text-slate-400">Student Feed Concept</p>
                        <p className="text-sm font-bold text-navy-900">Campus Highlights</p>
                      </div>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-medium text-slate-500">
                        Illustrative
                      </span>
                    </div>

                    <div className="mt-3.5 flex flex-wrap gap-1.5">
                      {PREVIEW_CATEGORIES.map((category, idx) => (
                        <span
                          key={category}
                          className={
                            idx === 0
                              ? 'rounded-full bg-navy-900 px-2.5 py-1 text-[11px] font-medium text-white'
                              : 'rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600'
                          }
                        >
                          {category}
                        </span>
                      ))}
                    </div>

                    <div className="mt-4 space-y-2.5">
                      {HERO_PREVIEW_ROWS.map((item) => (
                        <div
                          key={item.title}
                          className="rounded-xl border border-slate-200/80 bg-white p-3 transition-colors hover:border-indigo-200 hover:bg-slate-50/50"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold text-navy-900">
                                {item.title}
                              </p>
                              <p className="mt-0.5 truncate text-[11px] text-slate-500">
                                {item.meta}
                              </p>
                            </div>
                            <span
                              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${item.tone}`}
                            >
                              {item.pill}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </Container>
    </section>
  );
}
