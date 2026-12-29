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
import { NotificationsPage } from '../pages/NotificationsPage';
import { ForgotPasswordPage } from '../pages/auth/ForgotPasswordPage';
import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';
import { ResetPasswordPage } from '../pages/auth/ResetPasswordPage';
import { StudentDashboardPage } from '../pages/student/StudentDashboardPage';
import { StudentProfilePage } from '../pages/student/StudentProfilePage';
import { MyEventsPage } from '../pages/student/MyEventsPage';
import { SavedOpportunitiesPage } from '../pages/student/SavedOpportunitiesPage';
import { EventsDiscoveryPage } from '../pages/events/EventsDiscoveryPage';
import { EventDetailsPage } from '../pages/events/EventDetailsPage';
import { OpportunitiesDiscoveryPage } from '../pages/opportunities/OpportunitiesDiscoveryPage';
import { OpportunityDetailsPage } from '../pages/opportunities/OpportunityDetailsPage';
import { AnnouncementsPage } from '../pages/announcements/AnnouncementsPage';
import { AnnouncementDetailPage } from '../pages/announcements/AnnouncementDetailPage';
import { OrganizerDashboardPage } from '../pages/organizer/OrganizerDashboardPage';
import { OrganizerEventsPage } from '../pages/organizer/OrganizerEventsPage';
import { OrganizerEventFormPage } from '../pages/organizer/OrganizerEventFormPage';
import { OrganizerAttendeesPage } from '../pages/organizer/OrganizerAttendeesPage';
import { OrganizerOpportunitiesPage } from '../pages/organizer/OrganizerOpportunitiesPage';

// Heavy / role-specific modules lazy-loaded to keep the initial public bundle lean.
const EventTicketPage = lazy(() =>
  import('../pages/student/EventTicketPage').then((m) => ({ default: m.EventTicketPage })),
);
const OrganizerAttendancePage = lazy(() =>
  import('../pages/organizer/OrganizerAttendancePage').then((m) => ({
    default: m.OrganizerAttendancePage,
  })),
);
const AdminDashboardPage = lazy(() =>
  import('../pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })),
);
const AdminUsersPage = lazy(() =>
  import('../pages/admin/AdminUsersPage').then((m) => ({ default: m.AdminUsersPage })),
);
const AdminEventsPage = lazy(() =>
  import('../pages/admin/AdminEventsPage').then((m) => ({ default: m.AdminEventsPage })),
);
const AdminOpportunitiesPage = lazy(() =>
  import('../pages/admin/AdminOpportunitiesPage').then((m) => ({
    default: m.AdminOpportunitiesPage,
  })),
);
const AdminAnnouncementsPage = lazy(() =>
  import('../pages/admin/AdminAnnouncementsPage').then((m) => ({
    default: m.AdminAnnouncementsPage,
  })),
);
const AdminAnalyticsPage = lazy(() =>
  import('../pages/admin/AdminAnalyticsPage').then((m) => ({ default: m.AdminAnalyticsPage })),
);
const AdminAuditLogsPage = lazy(() =>
  import('../pages/admin/AdminAuditLogsPage').then((m) => ({ default: m.AdminAuditLogsPage })),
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
        <Route
          path="/opportunities/saved"
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <SavedOpportunitiesPage />
            </ProtectedRoute>
          }
        />

        {/* Authenticated cross-role notification center */}
        <Route
          path="/notifications"
          element={
            <ProtectedRoute>
              <NotificationsPage />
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
        <Route
          path="/organizer/opportunities"
          element={
            <ProtectedRoute allowedRoles={['organizer', 'admin']}>
              <OrganizerOpportunitiesPage />
            </ProtectedRoute>
          }
        />

        {/* Admin console routes */}
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/users"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminUsersPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/events"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminEventsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/opportunities"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminOpportunitiesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/announcements"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminAnnouncementsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/analytics"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminAnalyticsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/audit-logs"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminAuditLogsPage />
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
                <Route path="/opportunities" element={<OpportunitiesDiscoveryPage />} />
                <Route path="/opportunities/:slug" element={<OpportunityDetailsPage />} />
                <Route path="/announcements" element={<AnnouncementsPage />} />
                <Route path="/announcements/:slug" element={<AnnouncementDetailPage />} />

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
