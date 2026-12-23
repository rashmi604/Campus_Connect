import { Navigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { Container } from '../common/Container';
import { LoadingState } from '../common/LoadingState';

export function PublicRoute({ children, redirectTo = '/account' }) {
  const { isAuthenticated, isLoading } = useAuth();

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
    return <Navigate to={redirectTo} replace />;
  }

  return children;
}
