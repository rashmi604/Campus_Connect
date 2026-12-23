import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { Container } from '../common/Container';
import { LoadingState } from '../common/LoadingState';

export function ProtectedRoute({ children, allowedRoles = null }) {
  const { isAuthenticated, isLoading, logoutRedirect, user } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <section className="py-24">
        <Container size="narrow">
          <LoadingState
            label="Verifying your session..."
            description="Checking secure authentication state"
          />
        </Container>
      </section>
    );
  }

  if (!isAuthenticated) {
    if (logoutRedirect) {
      return <Navigate to={logoutRedirect} replace />;
    }
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (Array.isArray(allowedRoles) && allowedRoles.length > 0 && !allowedRoles.includes(user?.role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return children;
}
