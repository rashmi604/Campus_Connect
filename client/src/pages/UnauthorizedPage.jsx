import { ArrowLeft, ShieldOff } from 'lucide-react';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { Container } from '../components/common/Container';

export function UnauthorizedPage() {
  return (
    <section className="relative overflow-hidden py-24 sm:py-32">
      <div
        className="bg-grid-subtle mask-radial-fade pointer-events-none absolute inset-0"
        aria-hidden="true"
      />
      <Container size="narrow" className="relative text-center">
        <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-100">
          <ShieldOff className="h-7 w-7" aria-hidden="true" />
        </div>
        <div className="mb-4 flex justify-center">
          <Badge tone="danger">Error 403 · Forbidden</Badge>
        </div>
        <h1 className="text-4xl font-bold tracking-[-0.03em] text-navy-900 sm:text-5xl">
          Access denied
        </h1>
        <p className="mx-auto mt-4 max-w-md text-base leading-relaxed text-slate-600">
          Your account does not have permission to view this page. Contact a CampusConnect
          administrator if you believe this is unexpected.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button to="/" size="lg" iconLeft={ArrowLeft}>
            Back to Home
          </Button>
          <Button to="/account" variant="secondary" size="lg">
            My Account
          </Button>
        </div>
      </Container>
    </section>
  );
}
