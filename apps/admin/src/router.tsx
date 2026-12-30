import { createBrowserRouter, createHashRouter, Outlet, type RouteObject } from 'react-router';
import { useAuth } from '@/auth/AuthContext';
import { LoginPage } from '@/auth/LoginPage';
import { ResetPasswordPage } from '@/auth/ResetPasswordPage';
import { env } from '@/env';
import { AppShell } from '@/layout/AppShell';
import { AuditLogPage } from '@/pages/AuditLogPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { GalleryPage } from '@/pages/GalleryPage';
import { PermissionsPage } from '@/pages/PermissionsPage';
import { ProfilePage } from '@/pages/ProfilePage';
import { ReportsPage } from '@/pages/ReportsPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { Guard, NoAccessPage, NotFoundPage, Splash } from '@/pages/SystemPages';
import { UsersPage } from '@/pages/UsersPage';
import { RESOURCES } from '@/resources/registry';
import { ResourceDetail } from '@/resources/ResourceDetail';
import { ResourceList } from '@/resources/ResourceList';

function Gate() {
  const { status } = useAuth();
  if (status === 'loading') return <Splash />;
  if (status === 'signed-out') return <LoginPage />;
  if (status === 'no-access') return <NoAccessPage />;
  return <Outlet />;
}

const resourceRoutes: RouteObject[] = RESOURCES.flatMap((r) => [
  {
    path: r.key,
    element: (
      <Guard module={r.module} {...(r.openToStaff ? { staff: true } : {})}>
        <ResourceList key={r.key} config={r} />
      </Guard>
    ),
  },
  {
    path: `${r.key}/:id`,
    element: (
      <Guard module={r.module} {...(r.openToStaff ? { staff: true } : {})}>
        <ResourceDetail key={r.key} config={r} />
      </Guard>
    ),
  },
]);

const routes: RouteObject[] = [
  { path: '/reset-password', element: <ResetPasswordPage /> },
  {
    element: <Gate />,
    children: [
      {
        element: <AppShell />,
        children: [
          { index: true, element: <Guard module="dashboard"><DashboardPage /></Guard> },
          { path: 'reports', element: <Guard module="reports"><ReportsPage /></Guard> },
          { path: 'gallery', element: <Guard module="media"><GalleryPage /></Guard> },
          { path: 'users', element: <Guard module="users"><UsersPage /></Guard> },
          { path: 'permissions', element: <Guard module="users"><PermissionsPage /></Guard> },
          { path: 'settings', element: <Guard module="settings"><SettingsPage /></Guard> },
          { path: 'audit', element: <Guard module="audit"><AuditLogPage /></Guard> },
          { path: 'profile', element: <ProfilePage /> },
          ...resourceRoutes,
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
];

export const router = env.router === 'hash' ? createHashRouter(routes) : createBrowserRouter(routes);
