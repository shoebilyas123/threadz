import { APP_NAME } from '@brainstormer/shared';
import type { Editor } from '@tiptap/core';
import { useMemo, useState } from 'react';
import { Outlet } from 'react-router';
import { ActiveEditorContext } from '../hooks/active-editor-context';
import { useLayoutTier } from '../hooks/use-layout-tier';
import { TopNavbar } from './top-navbar';

function DesktopOnlyNotice() {
  return (
    <div className="flex min-h-dvh items-center justify-center px-6 text-center">
      <p className="text-muted-foreground max-w-xs text-sm">
        {APP_NAME} works best on a larger screen. Please switch to a tablet or desktop.
      </p>
    </div>
  );
}

export function AppLayout() {
  const tier = useLayoutTier();
  const [editor, setEditor] = useState<Editor | null>(null);
  const contextValue = useMemo(() => ({ editor, setEditor }), [editor]);

  if (tier === 'phone') return <DesktopOnlyNotice />;

  return (
    <ActiveEditorContext.Provider value={contextValue}>
      <div className="flex h-dvh flex-col">
        <TopNavbar />
        <main className="min-w-0 flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </ActiveEditorContext.Provider>
  );
}
