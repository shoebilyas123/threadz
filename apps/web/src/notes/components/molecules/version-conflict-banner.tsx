import { components } from '@/globals';
import { RefreshCw } from 'lucide-react';

export function VersionConflictBanner({ onReload }: { onReload: () => void }) {
  return (
    <div className="bg-destructive/10 border-destructive/30 text-destructive sticky top-0 z-20 flex items-center justify-between gap-3 border-b px-4 py-2 text-sm">
      <span>This note changed elsewhere. Reload to see the latest version before continuing.</span>
      <components.Button size="sm" variant="outline" onClick={onReload} className="shrink-0">
        <RefreshCw className="size-3.5" />
        Reload
      </components.Button>
    </div>
  );
}
