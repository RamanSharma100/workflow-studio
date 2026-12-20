import { lazy, Suspense } from 'react';
import { Route, Routes, Outlet } from 'react-router-dom';

import ProtectedRoute from './components/ProtectedRoute';
import { ErrorBoundary, NotFound } from './components/errors';

const DashboardLayout = lazy(() => import('./components/layouts/DashboardLayout'));

const Home = lazy(() => import('./pages/Home'));
const Login = lazy(() => import('./pages/Login'));
const OAuth = lazy(() => import('./pages/OAuth'));
const Signup = lazy(() => import('./pages/Signup'));
const Studio = lazy(() => import('./pages/Studio'));
const AgentsPage = lazy(() => import('./pages/Agents'));
const Dashboard = lazy(() => import('./pages/dashboard'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const CreateNewPage = lazy(() => import('./pages/dashboard/studio/New'));
const StudioHome = lazy(() => import('./pages/dashboard/studio/StudioHome'));
const SettingsPage = lazy(() => import('./pages/dashboard/Settings'));
const ProfilePage = lazy(() => import('./pages/dashboard/Profile'));
const RemoteControlPage = lazy(() => import('./pages/RemoteControlPage'));

interface RouteConfig {
  path?: string;
  index?: boolean;
  element?: React.ReactNode;
  isPrivate?: boolean;
  children?: RouteConfig[];
}

const appRoutes: RouteConfig[] = [
  {
    path: '/',
    element: <Home />,
    isPrivate: false,
  },
  { path: '/login', element: <Login /> },
  { path: '/signup', element: <Signup /> },
  { path: '/forgot-password', element: <ForgotPassword /> },
  { path: '/reset-password', element: <ResetPassword /> },
  {
    path: '/dashboard',
    isPrivate: true,
    element: (
      <DashboardLayout>
        <Outlet />
      </DashboardLayout>
    ),
    children: [
      {
        index: true,
        isPrivate: true,
        element: <Dashboard />,
      },
      {
        path: 'profile',
        isPrivate: true,
        element: <ProfilePage />,
      },
      {
        path: 'studio',
        children: [
          {
            index: true,
            isPrivate: true,
            element: <StudioHome />,
          },
          {
            path: 'new',
            isPrivate: true,
            element: <CreateNewPage />,
          },
          {
            path: 'agents',
            isPrivate: true,
            element: <AgentsPage />,
          },
          {
            path: ':workflowId',
            isPrivate: true,
            element: <Studio />,
          },
        ],
      },
      {
        path: 'settings',
        isPrivate: true,
        element: <SettingsPage />,
      },
      {
        path: 'remote-control',
        isPrivate: true,
        element: <RemoteControlPage />,
      },
      {
        path: 'remote-control/:agentId',
        isPrivate: true,
        element: <RemoteControlPage />,
      },
    ],
  },
  {
    path: '/oauth',
    isPrivate: true,
    element: <OAuth />,
  },
  {
    path: '*',
    element: <NotFound />,
  },
];

const renderRoutes = (routes: RouteConfig[], basePath = '') => {
  return routes.map((route, idx) => {
    const key = `${basePath}-${route.path || 'index'}-${idx}`;

    // Apply ProtectedRoute conditionally if the route requires it.
    let Element = route.element;
    if (route.isPrivate && Element) {
      Element = <ProtectedRoute isPrivate>{Element}</ProtectedRoute>;
    }

    if (route.children) {
      return (
        <Route key={key} path={route.path} element={Element}>
          {renderRoutes(route.children, route.path || basePath)}
        </Route>
      );
    }

    return route.index ? (
      <Route key={key} index element={Element} />
    ) : (
      <Route key={key} path={route.path} element={Element} />
    );
  });
};

const PageFallback = () => (
  <div className="min-h-screen w-full flex items-center justify-center bg-bg text-text-muted text-xs font-medium">
    <div className="flex items-center gap-2.5">
      <span className="h-4 w-4 rounded-full border-2 border-violet-500 border-t-transparent animate-spin" />
      <span>Loading...</span>
    </div>
  </div>
);

const AppRouter = () => {
  return (
    <ErrorBoundary>
      <Suspense fallback={<PageFallback />}>
        <Routes>{renderRoutes(appRoutes)}</Routes>
      </Suspense>
    </ErrorBoundary>
  );
};

export default AppRouter;
