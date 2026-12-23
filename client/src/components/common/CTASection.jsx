import { motion } from 'framer-motion';
import { ArrowRight, Code2 } from 'lucide-react';
import { Container } from './Container';
import { Button } from './Button';
import { Badge } from './Badge';
import { GITHUB_REPO_URL } from '../../utils/constants';

export function CTASection({
  id = 'get-started',
  eyebrow = 'Foundation Ready',
  title = 'Explore the future of connected campus life.',
  description = 'Module 1 establishes the CampusConnect architecture, design system, and API foundation. Authentication, event discovery, and student dashboards arrive in upcoming modules.',
  primaryLabel = 'Preview the Platform',
  primaryHref = '#opportunities',
  secondaryLabel = 'View on GitHub',
  secondaryHref = GITHUB_REPO_URL,
}) {
  return (
    <section id={id} className="py-20 sm:py-24">
      <Container>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="surface-gradient-brand relative overflow-hidden rounded-3xl px-6 py-14 text-center shadow-[0_32px_70px_-28px_rgba(30,27,75,0.55)] sm:px-12 sm:py-20"
        >
          <div className="bg-grid-dark mask-radial-fade pointer-events-none absolute inset-0" aria-hidden="true" />
          <div
            className="pointer-events-none absolute -top-24 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-violet-500/25 blur-3xl"
            aria-hidden="true"
          />

          <div className="relative z-10 mx-auto max-w-2xl">
            <div className="mb-5 flex justify-center">
              <Badge tone="dark">{eyebrow}</Badge>
            </div>
            <h2 className="text-3xl font-bold tracking-[-0.03em] text-white sm:text-4xl lg:text-[2.6rem] lg:leading-[1.12]">
              {title}
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-indigo-100/85">
              {description}
            </p>

            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button
                href={primaryHref}
                variant="inverse"
                size="lg"
                iconRight={ArrowRight}
                className="w-full sm:w-auto"
              >
                {primaryLabel}
              </Button>
              <Button
                href={secondaryHref}
                external
                variant="inverseOutline"
                size="lg"
                iconLeft={Code2}
                className="w-full sm:w-auto"
              >
                {secondaryLabel}
              </Button>
            </div>
          </div>
        </motion.div>
      </Container>
    </section>
  );
}
