import { components, lib } from '@/globals';
import {
  REVIEW_INTERVAL_MAX_SEC,
  REVIEW_INTERVAL_MIN_SEC,
  REVIEW_MODES,
  REVIEW_TYPES,
  REVIEW_TYPE_LABELS,
  type ReviewMode,
  type ReviewType,
} from '@brainstormer/shared';
import { Check, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useReviewSettings } from '../../hooks/use-review-settings';

const MODE_LABELS: Record<ReviewMode, string> = { MANUAL: 'Manual', AUTO: 'Auto' };

function clampInterval(value: number): number {
  return Math.min(REVIEW_INTERVAL_MAX_SEC, Math.max(REVIEW_INTERVAL_MIN_SEC, value));
}

/**
 * The sparkle trigger in the editor toolbar: opens a panel for the review mode, the Auto
 * interval and which review types run, all editing the user's global review settings.
 */
export function ReviewSettingsMenu() {
  const { settings, update } = useReviewSettings();
  const [intervalDraft, setIntervalDraft] = useState('');

  if (!settings) return null;

  const toggleType = (type: ReviewType, checked: boolean) => {
    const types = checked ? [...settings.types, type] : settings.types.filter((t) => t !== type);
    if (types.length === 0) return;
    update.mutate({ ...settings, types });
  };

  const commitInterval = () => {
    const parsed = Number.parseInt(intervalDraft, 10);
    if (Number.isFinite(parsed)) {
      update.mutate({ ...settings, intervalSec: clampInterval(parsed) });
    }
    setIntervalDraft('');
  };

  return (
    <components.DropdownMenu>
      <components.DropdownMenuTrigger asChild>
        <components.Button
          variant="ghost"
          size="icon-sm"
          className="rounded-full"
          aria-label="Review settings"
        >
          <Sparkles className="size-4" />
        </components.Button>
      </components.DropdownMenuTrigger>
      <components.DropdownMenuContent
        align="end"
        side="top"
        sideOffset={12}
        className="w-72 space-y-4 p-4"
      >
        <section className="space-y-2">
          <p className="text-foreground text-sm font-medium">Review Mode</p>
          <div className="bg-muted flex rounded-full p-1">
            {REVIEW_MODES.map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => update.mutate({ ...settings, mode })}
                className={lib.cn(
                  'flex-1 rounded-full px-3 py-1.5 text-sm font-medium transition-colors',
                  settings.mode === mode
                    ? 'bg-background text-foreground shadow-xs'
                    : 'text-muted-foreground',
                )}
              >
                {MODE_LABELS[mode]}
              </button>
            ))}
          </div>
        </section>

        <section className="space-y-2">
          <p className="text-foreground text-sm font-medium">Auto-Review Interval</p>
          <div className="border-input flex items-center justify-between rounded-full border px-4 py-2">
            <input
              type="number"
              min={REVIEW_INTERVAL_MIN_SEC}
              max={REVIEW_INTERVAL_MAX_SEC}
              disabled={settings.mode !== 'AUTO'}
              value={intervalDraft || String(settings.intervalSec)}
              onChange={(event) => setIntervalDraft(event.target.value)}
              onBlur={commitInterval}
              aria-label="Review interval in seconds"
              className="w-full bg-transparent text-center text-sm outline-none disabled:opacity-50"
            />
            <span className="border-input flex size-6 shrink-0 items-center justify-center rounded-full border text-xs">
              s
            </span>
          </div>
        </section>

        <section className="space-y-2">
          <p className="text-foreground text-sm font-medium">Review Types</p>
          <div className="bg-muted/50 space-y-1 rounded-lg p-2">
            {REVIEW_TYPES.map((type) => {
              const checked = settings.types.includes(type);
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => toggleType(type, !checked)}
                  className="hover:bg-accent flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm"
                >
                  <Check className={lib.cn('size-4', checked ? 'opacity-100' : 'opacity-0')} />
                  {REVIEW_TYPE_LABELS[type]}
                </button>
              );
            })}
          </div>
        </section>
      </components.DropdownMenuContent>
    </components.DropdownMenu>
  );
}
