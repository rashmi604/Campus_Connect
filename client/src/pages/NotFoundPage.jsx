import { ArrowLeft, Compass } from 'lucide-react';
import { Button } from '../components/common/Button';
import { Container } from '../components/common/Container';
import { Badge } from '../components/common/Badge';

export function NotFoundPage() {
  return (
    <section className="relative overflow-hidden py-24 sm:py-32">
      <div className="bg-grid-subtle mask-radial-fade pointer-events-none absolute inset-0" aria-hidden="true" />
      <Container size="narrow" className="relative text-center">
        <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-100">
          <Compass className="h-7 w-7" aria-hidden="true" />
        </div>
        <div className="mb-4 flex justify-center">
          <Badge tone="brand">Error 404</Badge>
        </div>
        <h1 className="text-4xl font-bold tracking-[-0.03em] text-navy-900 sm:text-5xl">
          Page not found
        </h1>
        <p className="mx-auto mt-4 max-w-md text-base leading-relaxed text-slate-600">
          The page you are looking for does not exist in Module 1 of CampusConnect. Return to the
          landing page to explore the platform foundation.
        </p>
        <div className="mt-8 flex justify-center">
          <Button to="/" size="lg" iconLeft={ArrowLeft}>
            Back to Home
          </Button>
        </div>
      </Container>
    </section>
  );
}
