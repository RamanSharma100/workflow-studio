import { lazy, Suspense } from 'react';
import { Route, Navigate, Routes, useLocation } from 'react-router-dom';
import useAuth from './hooks/useAuth';

type RouteType = {
  name: string;
  path: string;
  exact?: boolean;
  isPrivate?: boolean;
  component: React.ComponentType;
  children?: React.ReactNode;
  redirect?: string;
};

const routes: RouteType[] = [
  {
    name: 'Home',
    path: '/',
    component: lazy(() => import('./pages/Home')),
  },
  {
    name: 'Login',
    path: '/login',
    component: lazy(() => import('./pages/Login')),
  },
  {
    name: 'Signup',
    path: '/signup',
    component: lazy(() => import('./pages/Signup')),
  },
  {
    name: 'Dashboard',
    path: '/dashboard',
    component: lazy(() => import('./pages/Dashboard')),
    isPrivate: true,
  },
  {
    name: 'Studio',
    path: '/studio',
    component: lazy(() => import('./pages/Studio')),
    isPrivate: true,
  },
  {
    name: 'OAuth',
    path: '/oauth',
    component: lazy(() => import('./pages/OAuth')),
    isPrivate: true,
  },
];

const AppRouter = () => {
  const { isAuthenticated, isLoading } = useAuth();
  const { pathname, search } = useLocation();
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <Routes>
        {routes.map((route) => {
          const { path, component: Component, redirect, isPrivate } = route;
          if (isPrivate && !isAuthenticated && !isLoading) {
            return (
              <Route
                key={route.name}
                path={path}
                element={
                  <Navigate
                    to={`/login?redirect=${pathname}${search}`}
                    replace
                  />
                }
              />
            );
          }
          return (
            <Route
              key={route.name}
              path={path}
              element={
                redirect ? <Navigate to={redirect} replace /> : <Component />
              }
              children={route.children}
            />
          );
        })}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
};

export default AppRouter;
