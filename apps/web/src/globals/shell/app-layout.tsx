import { components as workspaceComponents } from '@/workspace';
import { Outlet } from 'react-router';
import { useLayoutTier } from '../hooks/use-layout-tier';

export function AppLayout() {
  const tier = useLayoutTier();
  const isDesktop = tier === 'desktop';

  return (
    <div className="flex h-dvh flex-col">
      {isDesktop ? null : <workspaceComponents.MobileTopBar />}

      <div className="flex min-h-0 flex-1">
        {isDesktop ? (
          <workspaceComponents.Sidebar className="border-border w-72 shrink-0 border-r" />
        ) : null}

        <main className="min-w-0 flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
