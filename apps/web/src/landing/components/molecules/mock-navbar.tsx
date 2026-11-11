import { components } from '@/globals';
import { Sparkles } from 'lucide-react';

interface MockNavbarProps {
  modeLabel?: string;
  wordCount?: number;
  unitsLeft?: number;
}

/** Static recreation of the real app's top bar — no sidebar, a floating center pill, no live data. */
export function MockNavbar({ modeLabel = 'Auto', wordCount, unitsLeft }: MockNavbarProps) {
  return (
    <header className="border-border flex h-14 shrink-0 items-center justify-between gap-4 border-b px-4">
      <span className="flex size-9 items-center justify-center rounded-full">
        <components.Logo className="size-9" />
      </span>

      <div className="bg-card border-border shadow-floating flex items-center gap-1 rounded-full border px-2 py-1">
        <span className="text-muted-foreground px-1 text-xs font-medium">{modeLabel}</span>
        {wordCount !== undefined ? (
          <span className="text-muted-foreground px-2 text-xs tabular-nums">{wordCount} words</span>
        ) : null}
        {unitsLeft !== undefined ? (
          <span className="text-muted-foreground px-1 text-xs tabular-nums">
            {unitsLeft} {unitsLeft === 1 ? 'unit' : 'units'} left
          </span>
        ) : null}
        <span className="text-muted-foreground flex size-8 items-center justify-center rounded-full">
          <Sparkles className="size-4" />
        </span>
      </div>

      <span className="bg-muted size-9 rounded-full" />
    </header>
  );
}
