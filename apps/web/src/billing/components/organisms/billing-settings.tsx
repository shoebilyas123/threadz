import { components, lib } from '@/globals';
import {
  CURRENCIES,
  type Currency,
  INR_TIMEZONE,
  PRICES,
  SUBSCRIPTION_INTERVALS,
  type SubscriptionInterval,
} from '@brainstormer/shared';
import { TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { useBilling } from '../../hooks/use-billing';
import { useBillingHistory } from '../../hooks/use-billing-history';
import { daysUntil } from '../../lib/days-until';
import { formatPrice } from '../../lib/format-price';

const INTERVAL_LABELS: Record<SubscriptionInterval, string> = {
  MONTHLY: 'Monthly',
  YEARLY: 'Yearly',
};

const URGENT_DAYS_REMAINING = 10;

function defaultCurrency(): Currency {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone === INR_TIMEZONE ? 'INR' : 'USD';
  } catch {
    return 'USD';
  }
}

/** Settings page card showing the user's plan/usage, subscribe/cancel controls, and history. */
export function BillingSettings() {
  const { usage, subscribe, cancel } = useBilling();
  const history = useBillingHistory();
  const [currency, setCurrency] = useState<Currency>(defaultCurrency);
  const [billingInterval, setBillingInterval] = useState<SubscriptionInterval>('MONTHLY');
  const [confirmingCancel, setConfirmingCancel] = useState(false);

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
  const isCancelling = Boolean(summary?.cancelAtPeriodEnd);
  const endDate = summary ? new Date(summary.cycleEnd).toLocaleDateString() : null;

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
          isCancelling ? (
            daysUntil(summary.cycleEnd) < URGENT_DAYS_REMAINING ? (
              <p
                role="alert"
                className="text-destructive bg-destructive/10 flex items-start gap-2 rounded-sm px-3 py-2 text-sm"
              >
                <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                <span>Your subscription ends on {endDate}.</span>
              </p>
            ) : (
              <p className="text-muted-foreground text-sm">Your subscription ends on {endDate}.</p>
            )
          ) : (
            <p className="text-muted-foreground text-sm">Renews/resets on {endDate}.</p>
          )
        ) : null}

        {isPaid ? (
          isCancelling ? null : (
            <components.Button
              type="button"
              variant="outline"
              className="text-destructive"
              disabled={cancel.isPending}
              onClick={() => setConfirmingCancel(true)}
            >
              {cancel.isPending ? 'Cancelling…' : 'Cancel subscription'}
            </components.Button>
          )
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

        <div className="space-y-3 pt-2">
          <h3 className="text-sm font-medium">Billing history</h3>
          {history.isPending ? (
            <components.Skeleton className="h-24 w-full" />
          ) : history.data && history.data.length > 0 ? (
            <components.Table>
              <components.TableHeader>
                <components.TableRow>
                  <components.TableHead>Plan</components.TableHead>
                  <components.TableHead>Period</components.TableHead>
                  <components.TableHead>Status</components.TableHead>
                </components.TableRow>
              </components.TableHeader>
              <components.TableBody>
                {history.data.map((entry) => (
                  <components.TableRow key={entry.id}>
                    <components.TableCell>
                      {INTERVAL_LABELS[entry.interval]} {entry.currency}
                    </components.TableCell>
                    <components.TableCell>
                      {entry.currentPeriodStart
                        ? new Date(entry.currentPeriodStart).toLocaleDateString()
                        : '—'}
                      {' – '}
                      {entry.currentPeriodEnd
                        ? new Date(entry.currentPeriodEnd).toLocaleDateString()
                        : '—'}
                    </components.TableCell>
                    <components.TableCell className="capitalize">
                      {entry.label}
                    </components.TableCell>
                  </components.TableRow>
                ))}
              </components.TableBody>
            </components.Table>
          ) : (
            <p className="text-muted-foreground text-sm">No billing history yet.</p>
          )}
        </div>
      </components.CardContent>

      <components.AlertDialog open={confirmingCancel} onOpenChange={setConfirmingCancel}>
        <components.AlertDialogContent>
          <components.AlertDialogHeader>
            <components.AlertDialogTitle>Cancel subscription?</components.AlertDialogTitle>
            <components.AlertDialogDescription>
              You&apos;ll keep paid access until {endDate ?? 'the end of your current cycle'}. This
              cannot be undone.
            </components.AlertDialogDescription>
          </components.AlertDialogHeader>
          <components.AlertDialogFooter>
            <components.AlertDialogCancel>Keep subscription</components.AlertDialogCancel>
            <components.AlertDialogAction
              variant="destructive"
              onClick={() => {
                cancel.mutate();
                setConfirmingCancel(false);
              }}
            >
              Cancel subscription
            </components.AlertDialogAction>
          </components.AlertDialogFooter>
        </components.AlertDialogContent>
      </components.AlertDialog>
    </components.Card>
  );
}
