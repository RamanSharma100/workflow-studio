import useAuth from '@/hooks/useAuth';
import { Navigate, useLocation } from 'react-router-dom';

const ProtectedRoute = ({
  children,
  isPrivate = false,
}: {
  children: React.ReactNode;
  isPrivate?: boolean;
}) => {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();
  const { pathname, search } = location;

  if (isPrivate && !isAuthenticated && !isLoading) {
    return <Navigate to={`/login?redirect=${pathname}${search}`} replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
