import { Route, Routes } from 'react-router-dom';
import { MainLayout } from '../layouts/MainLayout';
import { Container } from '../components/common/Container';
import { NotFoundPage } from '../pages/NotFoundPage';

function FoundationPlaceholder() {
  return (
    <section className="py-24 text-center">
      <Container size="narrow">
        <h1 className="text-4xl font-bold tracking-[-0.03em] text-navy-900">
          CampusConnect Design System
        </h1>
        <p className="mt-3 text-slate-600">
          Reusable components and responsive layout shell are initialized.
        </p>
      </Container>
    </section>
  );
}

export function AppRoutes() {
  return (
    <MainLayout>
      <Routes>
        <Route path="/" element={<FoundationPlaceholder />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </MainLayout>
  );
}
