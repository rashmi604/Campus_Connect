import { Navigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { Container } from '../common/Container';
import { LoadingState } from '../common/LoadingState';

export function PublicRoute({ children, redirectTo = null }) {
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) {
    return (
      <section className="py-24">
        <Container size="narrow">
          <LoadingState
            label="Checking session status..."
            description="Please wait a moment"
          />
        </Container>
      </section>
    );
  }

  if (isAuthenticated) {
    const defaultTarget =
      user?.role === 'admin'
        ? '/admin/dashboard'
        : user?.role === 'organizer'
          ? '/organizer/dashboard'
          : user?.role === 'student'
            ? '/dashboard'
            : '/account';
    return <Navigate to={redirectTo || defaultTarget} replace />;
  }

  return children;
}
