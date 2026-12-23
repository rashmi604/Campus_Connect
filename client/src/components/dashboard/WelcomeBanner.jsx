import { motion } from 'framer-motion';
import { ArrowRight, Sparkles } from 'lucide-react';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';

export function WelcomeBanner({ studentName = 'Student', completionPercentage = 0 }) {
  const firstName = studentName?.trim() || 'Student';

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="surface-gradient-brand relative overflow-hidden rounded-3xl px-6 py-8 text-white shadow-[0_24px_60px_-28px_rgba(30,27,75,0.55)] sm:px-9 sm:py-9"
    >
      <div className="bg-grid-dark mask-radial-fade pointer-events-none absolute inset-0" aria-hidden="true" />
      <div
        className="pointer-events-none absolute -top-20 -right-12 h-64 w-64 rounded-full bg-violet-400/20 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative z-10 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div className="max-w-2xl">
          <Badge tone="dark" icon={Sparkles}>
            Student Dashboard
          </Badge>
          <h2 className="mt-4 text-2xl font-bold tracking-[-0.03em] text-white sm:text-3xl">
            Welcome back, {firstName}!
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-indigo-100/85 sm:text-[0.95rem]">
            Your campus journey starts here. Keep your profile updated and get ready to explore
            exciting opportunities.
          </p>
        </div>

        <div className="shrink-0">
          <Button
            to={completionPercentage < 100 ? '/profile?edit=true' : '/profile'}
            variant="inverse"
            size="md"
            iconRight={ArrowRight}
          >
            {completionPercentage < 100 ? 'Complete Profile' : 'View My Profile'}
          </Button>
        </div>
      </div>
    </motion.section>
  );
}
