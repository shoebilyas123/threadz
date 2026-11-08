import { components } from '@/globals';
import { Sparkles } from 'lucide-react';

interface MockSelectionMenuProps {
  x: number;
  y: number;
  reviewing: boolean;
}

/** Static recreation of the "Review now / Ask AI" menu that floats below a Manual-mode selection. */
export function MockSelectionMenu({ x, y, reviewing }: MockSelectionMenuProps) {
  return (
    <div
      aria-hidden
      className="border-border bg-card shadow-popover absolute z-30 flex items-center gap-1 rounded-sm border p-2"
      style={{ left: x, top: y }}
    >
      <components.Button variant="ghost" size="xs" disabled={reviewing}>
        Review now
      </components.Button>
      <components.Button variant="ghost" size="xs" disabled={reviewing}>
        <Sparkles />
        Ask AI
      </components.Button>
    </div>
  );
}
