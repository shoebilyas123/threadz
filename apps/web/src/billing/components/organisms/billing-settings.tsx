import { components } from '@/globals';
import type { SubscriptionInterval } from '@brainstormer/shared';
import { TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { INTERVAL_LABELS } from '../../constants/interval-labels';
import { useBilling } from '../../hooks/use-billing';
import { useBillingHistory } from '../../hooks/use-billing-history';
import { usePricing } from '../../hooks/use-pricing';
import { daysUntil } from '../../lib/days-until';
import { PlanPicker } from '../molecules/plan-picker';

const URGENT_DAYS_REMAINING = 10;

/** Settings page card showing the user's plan/usage, subscribe/cancel controls, and history. */
export function BillingSettings() {
  const { usage, subscribe, cancel } = useBilling();
  const history = useBillingHistory();
  const pricing = usePricing();
  const [billingInterval, setBillingInterval] = useState<SubscriptionInterval>('MONTHLY');
  const [confirmingCancel, setConfirmingCancel] = useState(false);

  if (usage.isPending || pricing.isPending) {
    return (
      <div className="space-y-3">
        <components.Skeleton className="h-9 w-full" />
        <components.Skeleton className="h-9 w-2/3" />
      </div>
    );
  }

  if (!pricing.data) return null;

  const summary = usage.data;
  const isPaid = summary?.plan === 'PAID';
  const isCancelling = Boolean(summary?.cancelAtPeriodEnd);
  const endDate = summary ? new Date(summary.periodEnd).toLocaleDateString() : null;
  const resetDate = summary ? new Date(summary.cycleEnd).toLocaleDateString() : null;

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
            daysUntil(summary.periodEnd) < URGENT_DAYS_REMAINING ? (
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
            <p className="text-muted-foreground text-sm">
              Renews/resets on {endDate}.
              {resetDate === endDate ? null : ` Your units reset on ${resetDate}.`}
            </p>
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
        ) : pricing.data.subscribable ? (
          <>
            <PlanPicker
              value={billingInterval}
              onChange={setBillingInterval}
              prices={pricing.data.prices}
              currency={pricing.data.currency}
            />

            <components.Button
              type="button"
              disabled={subscribe.isPending}
              onClick={() => subscribe.mutate({ interval: billingInterval })}
            >
              {subscribe.isPending ? 'Starting checkout…' : 'Subscribe'}
            </components.Button>
          </>
        ) : (
          <p className="text-muted-foreground text-sm">
            International payments are coming soon. Check back shortly to subscribe.
          </p>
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
