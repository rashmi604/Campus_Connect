import { motion } from 'framer-motion';
import { Award, Search, UserPlus } from 'lucide-react';
import { Container } from '../common/Container';
import { SectionHeading } from '../common/SectionHeading';
import { HOW_IT_WORKS_STEPS } from '../../utils/constants';

const ICON_MAP = {
  UserPlus,
  Search,
  Award,
};

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="border-y border-slate-200/80 bg-slate-50/75 py-20 sm:py-24"
    >
      <Container>
        <SectionHeading
          eyebrow="How It Works"
          title="A clear three-step campus workflow"
          description="Planned around intuitive student discovery, streamlined organizer publishing, and active campus participation."
        />

        <div className="relative mt-14 grid gap-6 md:grid-cols-3 md:gap-8">
          <div
            className="pointer-events-none absolute top-11 right-[16%] left-[16%] hidden h-px bg-gradient-to-r from-indigo-200 via-violet-200 to-indigo-200 md:block"
            aria-hidden="true"
          />

          {HOW_IT_WORKS_STEPS.map((item, index) => {
            const Icon = ICON_MAP[item.icon];
            return (
              <motion.article
                key={item.step}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.45, delay: index * 0.08, ease: [0.22, 1, 0.36, 1] }}
                className="relative flex flex-col items-start rounded-2xl border border-slate-200/80 bg-white p-7 shadow-[var(--shadow-subtle)] md:items-center md:text-center"
              >
                <div className="relative z-10 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-900 via-indigo-600 to-violet-600 text-white shadow-[var(--shadow-brand)]">
                  {Icon && <Icon className="h-5 w-5" aria-hidden="true" />}
                </div>
                <span className="mt-5 font-[var(--font-mono)] text-xs font-medium tracking-wider text-indigo-600">
                  STEP {item.step}
                </span>
                <h3 className="mt-2 text-lg font-bold tracking-[-0.02em] text-navy-900">
                  {item.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                  {item.description}
                </p>
              </motion.article>
            );
          })}
        </div>
      </Container>
    </section>
  );
}
