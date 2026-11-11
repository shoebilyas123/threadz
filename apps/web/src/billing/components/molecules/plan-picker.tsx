import { lib } from '@/globals';
import {
  PAID_UNITS_PER_CYCLE,
  SUBSCRIPTION_INTERVALS,
  type Currency,
  type SubscriptionInterval,
} from '@brainstormer/shared';
import { Check } from 'lucide-react';
import { useId } from 'react';
import { INTERVAL_LABELS } from '../../constants/interval-labels';
import { PLAN_DESCRIPTIONS } from '../../constants/plan-descriptions';
import { approxWordsForUnits } from '../../lib/approx-words';
import { formatPrice } from '../../lib/format-price';
import { yearlySavingsPercent } from '../../lib/yearly-savings';

interface PlanPickerProps {
  value: SubscriptionInterval;
  onChange: (interval: SubscriptionInterval) => void;
  prices: Record<SubscriptionInterval, number>;
  currency: Currency;
}

/** Side-by-side monthly and yearly plan cards showing price, monthly units and what the plan offers. */
export function PlanPicker({ value, onChange, prices, currency }: PlanPickerProps) {
  const groupName = useId();
  const savings = yearlySavingsPercent(prices);
  const words = approxWordsForUnits(PAID_UNITS_PER_CYCLE).toLocaleString();

  return (
    <div className="space-y-3">
      <fieldset className="grid gap-3 sm:grid-cols-2">
        <legend className="sr-only">Billing interval</legend>
        {SUBSCRIPTION_INTERVALS.map((interval) => {
          const selected = value === interval;

          return (
            <label
              key={interval}
              className={lib.cn(
                'flex cursor-pointer flex-col gap-2 rounded-sm border p-4 text-left transition-colors',
                'has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50',
                selected ? 'border-primary bg-accent/50' : 'border-border hover:bg-accent/50',
              )}
            >
              <input
                type="radio"
                name={groupName}
                className="sr-only"
                checked={selected}
                onChange={() => onChange(interval)}
              />
              <span className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-sm font-medium">
                  {selected ? <Check className="size-4" /> : null}
                  {INTERVAL_LABELS[interval]}
                </span>
                {interval === 'YEARLY' && savings > 0 ? (
                  <span className="bg-primary text-primary-foreground rounded-full px-2 py-0.5 text-xs font-medium">
                    Save {savings}%
                  </span>
                ) : null}
              </span>

              <span>
                <span className="text-2xl font-semibold">
                  {formatPrice(prices[interval], currency)}
                </span>
                <span className="text-muted-foreground text-sm">
                  {' '}
                  / {interval === 'YEARLY' ? 'year' : 'month'}
                </span>
              </span>

              {interval === 'YEARLY' ? (
                <span className="text-muted-foreground text-xs">
                  Just {formatPrice(Math.round(prices.YEARLY / 12), currency)} a month
                </span>
              ) : null}

              <span className="text-sm font-medium">{PAID_UNITS_PER_CYCLE} units every month</span>
              {interval === 'YEARLY' ? (
                <span className="text-sm font-medium">
                  {(PAID_UNITS_PER_CYCLE * 12).toLocaleString()} units across the year
                </span>
              ) : null}
              <span className="text-muted-foreground text-xs">
                About {words} words of your writing reviewed each month
              </span>
              <span className="text-muted-foreground text-sm">{PLAN_DESCRIPTIONS[interval]}</span>
            </label>
          );
        })}
      </fieldset>

      <p className="text-muted-foreground text-sm">
        Every review reads your whole note, so it checks new writing against what you have already
        said.
      </p>
    </div>
  );
}
