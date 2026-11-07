import { lazy } from 'react';
import { createBrowserRouter } from 'react-router';
import { AppLayout } from './app-layout';
import { NotFound } from './not-found';
import { RequireAuth, RequireGuest, RootRedirect } from './route-guards';

const LoginPage = lazy(() => import('@/auth/pages/login'));
const VerifyOtpPage = lazy(() => import('@/auth/pages/verify-otp'));
const AccountSetupPage = lazy(() => import('@/auth/pages/account-setup'));
const ProfileSettingsPage = lazy(() => import('@/profile/pages/profile-settings'));
const LlmSettingsPage = lazy(() => import('@/llm-settings/pages/llm-settings'));
const BillingSettingsPage = lazy(() => import('@/billing/pages/billing-settings'));
const WorkspaceHomePage = lazy(() => import('@/workspace/pages/home'));
const WorkspaceFolderPage = lazy(() => import('@/workspace/pages/folder'));
const NotePage = lazy(() => import('@/notes/pages/note'));

export const router = createBrowserRouter([
  { path: '/', element: <RootRedirect /> },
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
          { path: '/app', element: <WorkspaceHomePage /> },
          { path: '/app/folders/:folderId', element: <WorkspaceFolderPage /> },
          { path: '/notes/:noteId', element: <NotePage /> },
          { path: '/settings/profile', element: <ProfileSettingsPage /> },
          { path: '/settings/llm', element: <LlmSettingsPage /> },
          { path: '/settings/billing', element: <BillingSettingsPage /> },
        ],
      },
    ],
  },
  { path: '*', element: <NotFound /> },
]);
