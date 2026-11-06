import { lazy } from 'react';
import { createBrowserRouter } from 'react-router';
import { AppLayout } from './app-layout';
import { RequireAuth, RequireGuest } from './route-guards';
import { WorkspacePlaceholder } from './workspace-placeholder';

const LoginPage = lazy(() => import('@/auth/pages/login'));
const VerifyOtpPage = lazy(() => import('@/auth/pages/verify-otp'));
const AccountSetupPage = lazy(() => import('@/auth/pages/account-setup'));
const ProfileSettingsPage = lazy(() => import('@/profile/pages/profile-settings'));

export const router = createBrowserRouter([
  {
    element: <RequireGuest />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/login/verify', element: <VerifyOtpPage /> },
    ],
  },
  {
    element: <RequireAuth />,
    children: [
      { path: '/setup', element: <AccountSetupPage /> },
      {
        element: <AppLayout />,
        children: [
          { path: '/', element: <WorkspacePlaceholder /> },
          { path: '/settings/profile', element: <ProfileSettingsPage /> },
        ],
      },
    ],
  },
  { path: '*', element: <WorkspacePlaceholder /> },
]);
