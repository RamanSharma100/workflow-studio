import { lazy, Suspense } from 'react';
import { Route, Navigate, Routes, useLocation, Outlet } from 'react-router-dom';

import useAuth from './hooks/useAuth';
import { DashboardLayout } from './components';

const Home = lazy(() => import('./pages/Home'));
const Login = lazy(() => import('./pages/Login'));
const OAuth = lazy(() => import('./pages/OAuth'));
const Signup = lazy(() => import('./pages/Signup'));
const Studio = lazy(() => import('./pages/Studio'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const AgentsPage = lazy(() => import('./pages/Agents'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));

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

const AppRouter = () => {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <Routes>
        <Route
          key="home-route"
          path="/"
          element={
            <ProtectedRoute>
              <Home />
            </ProtectedRoute>
          }
        />
        <Route key="login-route" path="/login" element={<Login />} />
        <Route key="signup-route" path="/signup" element={<Signup />} />
        <Route
          key="forgot-password-route"
          path="/forgot-password"
          element={<ForgotPassword />}
        />
        <Route
          key="reset-password-route"
          path="/reset-password"
          element={<ResetPassword />}
        />
        <Route
          key="dashboard-route"
          path="/dashboard"
          element={
            <ProtectedRoute isPrivate>
              <DashboardLayout>
                <Outlet />
              </DashboardLayout>
            </ProtectedRoute>
          }>
          <Route
            key="dashboard-nested-route"
            path=""
            element={
              <ProtectedRoute isPrivate>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            key="studio-nested-route"
            path="studio"
            element={
              <ProtectedRoute isPrivate>
                <h1> Studio Home Page</h1>
              </ProtectedRoute>
            }
          />
          <Route
            key="agents-nested-route"
            path="studio/agents"
            element={
              <ProtectedRoute isPrivate>
                <AgentsPage />
              </ProtectedRoute>
            }
          />
          <Route
            key="studio-nested-route"
            path="studio/:workflowId"
            element={
              <ProtectedRoute isPrivate>
                <Studio />
              </ProtectedRoute>
            }
          />
        </Route>
        <Route
          key="oauth-route"
          path="/oauth"
          element={
            <ProtectedRoute isPrivate>
              <OAuth />
            </ProtectedRoute>
          }
        />
        <Route
          key="fallback-route"
          path="*"
          element={<Navigate to="/" replace />}
        />
      </Routes>
    </Suspense>
  );
};

export default AppRouter;
