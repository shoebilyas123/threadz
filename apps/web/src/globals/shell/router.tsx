import { lazy } from 'react';
import { Navigate, type RouteObject, createBrowserRouter } from 'react-router';
import { LANDING_ONLY } from '../constants/app';
import { AppLayout } from './app-layout';
import { NotFound } from './not-found';
import { RequireAuth, RequireGuest } from './route-guards';

const LandingPage = lazy(() => import('@/landing/pages/landing'));
const ContactPage = lazy(() => import('@/contact/pages/contact'));
const LoginPage = lazy(() => import('@/auth/pages/login'));
const VerifyOtpPage = lazy(() => import('@/auth/pages/verify-otp'));
const AccountSetupPage = lazy(() => import('@/auth/pages/account-setup'));
const ProfileSettingsPage = lazy(() => import('@/profile/pages/profile-settings'));
const LlmSettingsPage = lazy(() => import('@/llm-settings/pages/llm-settings'));
const WorkspaceHomePage = lazy(() => import('@/workspace/pages/home'));
const WorkspaceFolderPage = lazy(() => import('@/workspace/pages/folder'));
const NotePage = lazy(() => import('@/notes/pages/note'));

/** Every route of the self-hosted app, left out of landing-only builds. */
const appRoutes: RouteObject[] = [
  { path: '/contact', element: <ContactPage /> },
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
        ],
      },
    ],
  },
];

export const router = createBrowserRouter([
  { path: '/', element: <LandingPage /> },
  ...(LANDING_ONLY ? [] : appRoutes),
  { path: '*', element: LANDING_ONLY ? <Navigate to="/" replace /> : <NotFound /> },
]);
