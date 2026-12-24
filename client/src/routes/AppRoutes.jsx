import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { MainLayout } from '../layouts/MainLayout';
import { ProtectedRoute } from '../components/auth/ProtectedRoute';
import { PublicRoute } from '../components/auth/PublicRoute';
import { LoadingState } from '../components/common/LoadingState';
import { Container } from '../components/common/Container';
import { LandingPage } from '../pages/LandingPage';
import { AccountPage } from '../pages/AccountPage';
import { UnauthorizedPage } from '../pages/UnauthorizedPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { ForgotPasswordPage } from '../pages/auth/ForgotPasswordPage';
import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';
import { ResetPasswordPage } from '../pages/auth/ResetPasswordPage';
import { StudentDashboardPage } from '../pages/student/StudentDashboardPage';
import { StudentProfilePage } from '../pages/student/StudentProfilePage';
import { MyEventsPage } from '../pages/student/MyEventsPage';
import { EventsDiscoveryPage } from '../pages/events/EventsDiscoveryPage';
import { EventDetailsPage } from '../pages/events/EventDetailsPage';
import { OrganizerDashboardPage } from '../pages/organizer/OrganizerDashboardPage';
import { OrganizerEventsPage } from '../pages/organizer/OrganizerEventsPage';
import { OrganizerEventFormPage } from '../pages/organizer/OrganizerEventFormPage';
import { OrganizerAttendeesPage } from '../pages/organizer/OrganizerAttendeesPage';

const EventTicketPage = lazy(() =>
  import('../pages/student/EventTicketPage').then((m) => ({ default: m.EventTicketPage })),
);
const OrganizerAttendancePage = lazy(() =>
  import('../pages/organizer/OrganizerAttendancePage').then((m) => ({
    default: m.OrganizerAttendancePage,
  })),
);

function LazyFallback() {
  return (
    <section className="py-20">
      <Container size="narrow">
        <LoadingState label="Loading module..." />
      </Container>
    </section>
  );
}

export function AppRoutes() {
  return (
    <Suspense fallback={<LazyFallback />}>
      <Routes>
        {/* Student workspace routes */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <StudentDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <StudentProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/my-events"
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <MyEventsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/my-events/:registrationId/ticket"
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <EventTicketPage />
            </ProtectedRoute>
          }
        />

        {/* Organizer workspace routes */}
        <Route
          path="/organizer/dashboard"
          element={
            <ProtectedRoute allowedRoles={['organizer', 'admin']}>
              <OrganizerDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/organizer/events"
          element={
            <ProtectedRoute allowedRoles={['organizer', 'admin']}>
              <OrganizerEventsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/organizer/events/create"
          element={
            <ProtectedRoute allowedRoles={['organizer', 'admin']}>
              <OrganizerEventFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/organizer/events/:eventId/edit"
          element={
            <ProtectedRoute allowedRoles={['organizer', 'admin']}>
              <OrganizerEventFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/organizer/events/:eventId/attendees"
          element={
            <ProtectedRoute allowedRoles={['organizer', 'admin']}>
              <OrganizerAttendeesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/organizer/events/:eventId/attendance"
          element={
            <ProtectedRoute allowedRoles={['organizer', 'admin']}>
              <OrganizerAttendancePage />
            </ProtectedRoute>
          }
        />

        {/* Public & Auth routes */}
        <Route
          path="*"
          element={
            <MainLayout>
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/events" element={<EventsDiscoveryPage />} />
                <Route path="/events/:slug" element={<EventDetailsPage />} />

                <Route
                  path="/login"
                  element={
                    <PublicRoute>
                      <LoginPage />
                    </PublicRoute>
                  }
                />
                <Route
                  path="/register"
                  element={
                    <PublicRoute>
                      <RegisterPage />
                    </PublicRoute>
                  }
                />
                <Route
                  path="/forgot-password"
                  element={
                    <PublicRoute>
                      <ForgotPasswordPage />
                    </PublicRoute>
                  }
                />
                <Route path="/reset-password/:token" element={<ResetPasswordPage />} />

                <Route
                  path="/account"
                  element={
                    <ProtectedRoute>
                      <AccountPage />
                    </ProtectedRoute>
                  }
                />

                <Route path="/unauthorized" element={<UnauthorizedPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </MainLayout>
          }
        />
      </Routes>
    </Suspense>
  );
}
