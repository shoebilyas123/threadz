import { components } from '@/globals';
import type { SubscriptionInterval } from '@brainstormer/shared';
import { useState } from 'react';
import { useBilling } from '../../hooks/use-billing';
import { usePricing } from '../../hooks/use-pricing';
import { PlanPicker } from '../molecules/plan-picker';

interface UpgradeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  unitsNeeded: number;
  unitsLeft: number;
}

/**
 * Tells the user a review needs more units than they can use, and offers a subscription when
 * they are on the free plan.
 */
export function UpgradeDialog({ open, onOpenChange, unitsNeeded, unitsLeft }: UpgradeDialogProps) {
  const { usage, subscribe } = useBilling();
  const pricing = usePricing();
  const [billingInterval, setBillingInterval] = useState<SubscriptionInterval>('MONTHLY');

  const isPaid = usage.data?.plan === 'PAID';
  const resetDate = usage.data ? new Date(usage.data.cycleEnd).toLocaleDateString() : null;

  const subscribeNow = () => {
    onOpenChange(false);
    subscribe.mutate({ interval: billingInterval });
  };

  return (
    <components.Dialog open={open} onOpenChange={onOpenChange}>
      <components.DialogContent className="sm:max-w-2xl">
        <components.DialogHeader>
          <components.DialogTitle>
            {isPaid ? 'Not enough units left' : 'Upgrade to keep reviewing'}
          </components.DialogTitle>
          <components.DialogDescription>
            This review needs {unitsNeeded} {unitsNeeded === 1 ? 'unit' : 'units'} and you have{' '}
            {unitsLeft} left.
            {isPaid && resetDate ? ` Your allowance resets on ${resetDate}.` : null}
          </components.DialogDescription>
        </components.DialogHeader>

        {!isPaid && pricing.data ? (
          pricing.data.subscribable ? (
            <PlanPicker
              value={billingInterval}
              onChange={setBillingInterval}
              prices={pricing.data.prices}
              currency={pricing.data.currency}
            />
          ) : (
            <p className="text-muted-foreground text-sm">
              International payments are coming soon. Check back shortly to subscribe.
            </p>
          )
        ) : null}

        <components.DialogFooter>
          <components.Button variant="outline" onClick={() => onOpenChange(false)}>
            {isPaid ? 'Close' : 'Not now'}
          </components.Button>
          {isPaid || !pricing.data?.subscribable ? null : (
            <components.Button
              disabled={subscribe.isPending || !pricing.data}
              onClick={subscribeNow}
            >
              Subscribe
            </components.Button>
          )}
        </components.DialogFooter>
      </components.DialogContent>
    </components.Dialog>
  );
}
