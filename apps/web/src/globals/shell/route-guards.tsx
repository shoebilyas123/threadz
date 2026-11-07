import { Navigate, Outlet, useLocation } from 'react-router';
import { useSession } from '../hooks/use-session';

function Loading() {
  return (
    <div className="flex min-h-dvh items-center justify-center">
      <span className="border-muted border-t-primary size-6 animate-spin rounded-full border-2" />
    </div>
  );
}

export function RequireAuth() {
  const { user, isLoading } = useSession();
  const location = useLocation();

  if (isLoading) return <Loading />;
  if (!user) return <Navigate to="/login" replace />;
  if (!user.onboarded && location.pathname !== '/setup') return <Navigate to="/setup" replace />;

  return <Outlet />;
}

export function RequireGuest() {
  const { user, isLoading } = useSession();

  if (isLoading) return <Loading />;
  if (user) return <Navigate to={user.onboarded ? '/app' : '/setup'} replace />;

  return <Outlet />;
}

/** The `/` route: no landing page yet, so this just sends people where they belong. */
export function RootRedirect() {
  const { user, isLoading } = useSession();

  if (isLoading) return <Loading />;
  if (!user) return <Navigate to="/login" replace />;

  return <Navigate to={user.onboarded ? '/app' : '/setup'} replace />;
}
