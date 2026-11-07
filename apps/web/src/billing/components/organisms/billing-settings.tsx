import { components, lib } from '@/globals';
import {
  CURRENCIES,
  type Currency,
  INR_TIMEZONE,
  PRICES,
  SUBSCRIPTION_INTERVALS,
  type SubscriptionInterval,
} from '@brainstormer/shared';
import { useState } from 'react';
import { useBilling } from '../../hooks/use-billing';
import { formatPrice } from '../../lib/format-price';

const INTERVAL_LABELS: Record<SubscriptionInterval, string> = {
  MONTHLY: 'Monthly',
  YEARLY: 'Yearly',
};

function defaultCurrency(): Currency {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone === INR_TIMEZONE ? 'INR' : 'USD';
  } catch {
    return 'USD';
  }
}

/** Settings page card showing the user's plan/usage and letting them subscribe or cancel. */
export function BillingSettings() {
  const { usage, subscribe, cancel } = useBilling();
  const [currency, setCurrency] = useState<Currency>(defaultCurrency);
  const [billingInterval, setBillingInterval] = useState<SubscriptionInterval>('MONTHLY');

  if (usage.isPending) {
    return (
      <div className="space-y-3">
        <components.Skeleton className="h-9 w-full" />
        <components.Skeleton className="h-9 w-2/3" />
      </div>
    );
  }

  const summary = usage.data;
  const isPaid = summary?.plan === 'PAID';

  return (
    <components.Card>
      <components.CardHeader>
        <components.CardTitle>Billing</components.CardTitle>
        <components.CardDescription>
          {summary
            ? `You're on the ${isPaid ? 'paid' : 'free'} plan - ${summary.unitsUsed}/${summary.unitsCap} reviews used this cycle.`
            : null}
        </components.CardDescription>
      </components.CardHeader>

      <components.CardContent className="space-y-6">
        {summary ? (
          <p className="text-muted-foreground text-sm">
            Renews/resets on {new Date(summary.cycleEnd).toLocaleDateString()}.
          </p>
        ) : null}

        {isPaid ? (
          <components.Button
            type="button"
            variant="outline"
            className="text-destructive"
            disabled={cancel.isPending}
            onClick={() => cancel.mutate()}
          >
            {cancel.isPending ? 'Cancelling…' : 'Cancel subscription'}
          </components.Button>
        ) : (
          <>
            <div className="space-y-2">
              <components.Label>Currency</components.Label>
              <div className="bg-muted flex rounded-full p-1">
                {CURRENCIES.map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setCurrency(value)}
                    className={lib.cn(
                      'flex-1 rounded-full px-3 py-1.5 text-sm font-medium transition-colors',
                      currency === value
                        ? 'bg-background text-foreground shadow-xs'
                        : 'text-muted-foreground',
                    )}
                  >
                    {value}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <components.Label>Billing interval</components.Label>
              <div className="bg-muted flex rounded-full p-1">
                {SUBSCRIPTION_INTERVALS.map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setBillingInterval(value)}
                    className={lib.cn(
                      'flex-1 rounded-full px-3 py-1.5 text-sm font-medium transition-colors',
                      billingInterval === value
                        ? 'bg-background text-foreground shadow-xs'
                        : 'text-muted-foreground',
                    )}
                  >
                    {INTERVAL_LABELS[value]} - {formatPrice(PRICES[currency][value], currency)}
                  </button>
                ))}
              </div>
            </div>

            <components.Button
              type="button"
              disabled={subscribe.isPending}
              onClick={() => subscribe.mutate({ interval: billingInterval, currency })}
            >
              {subscribe.isPending ? 'Starting checkout…' : 'Subscribe'}
            </components.Button>
          </>
        )}
      </components.CardContent>
    </components.Card>
  );
}
