import { components } from '@/globals';
import {
  REVIEW_INTERVAL_MAX_SEC,
  REVIEW_INTERVAL_MIN_SEC,
  REVIEW_TYPES,
  REVIEW_TYPE_LABELS,
  type ReviewType,
} from '@brainstormer/shared';
import { ListChecks } from 'lucide-react';
import { useState } from 'react';
import { useReviewSettings } from '../../hooks/use-review-settings';
import { useUsage } from '../../hooks/use-usage';

function clampInterval(value: number): number {
  return Math.min(REVIEW_INTERVAL_MAX_SEC, Math.max(REVIEW_INTERVAL_MIN_SEC, value));
}

/** Toolbar cluster for the review mode toggle, interval, review types and units left. */
export function ReviewControls() {
  const { settings, update } = useReviewSettings();
  const usage = useUsage();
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
    <div className="flex items-center gap-1">
      <components.Button
        variant="ghost"
        size="xs"
        onClick={() =>
          update.mutate({ ...settings, mode: settings.mode === 'AUTO' ? 'MANUAL' : 'AUTO' })
        }
      >
        {settings.mode === 'AUTO' ? 'Auto' : 'Manual'}
      </components.Button>

      {settings.mode === 'AUTO' ? (
        <input
          type="number"
          min={REVIEW_INTERVAL_MIN_SEC}
          max={REVIEW_INTERVAL_MAX_SEC}
          value={intervalDraft || String(settings.intervalSec)}
          onChange={(event) => setIntervalDraft(event.target.value)}
          onBlur={commitInterval}
          aria-label="Review interval in seconds"
          className="border-input h-6 w-14 rounded-md border bg-transparent px-1 text-center text-xs"
        />
      ) : null}

      <components.DropdownMenu>
        <components.DropdownMenuTrigger asChild>
          <components.Button variant="ghost" size="icon-xs" aria-label="Review types">
            <ListChecks />
          </components.Button>
        </components.DropdownMenuTrigger>
        <components.DropdownMenuContent align="end" side="top">
          {REVIEW_TYPES.map((type) => (
            <components.DropdownMenuCheckboxItem
              key={type}
              checked={settings.types.includes(type)}
              onCheckedChange={(checked) => toggleType(type, checked)}
              onSelect={(event) => event.preventDefault()}
            >
              {REVIEW_TYPE_LABELS[type]}
            </components.DropdownMenuCheckboxItem>
          ))}
        </components.DropdownMenuContent>
      </components.DropdownMenu>

      {usage.data ? (
        <span className="text-muted-foreground px-2 text-xs tabular-nums">
          {Math.max(usage.data.unitsCap - usage.data.unitsUsed, 0)} units left
        </span>
      ) : null}
    </div>
  );
}
