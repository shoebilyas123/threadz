import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Hooks as ReviewsHooks, api as reviewsApi } from '@/reviews';
import {
  type CreateSubscriptionInput,
  cancelSubscription,
  createSubscription,
} from '../api/billing';
import { openCheckout } from '../lib/razorpay-checkout';

/**
 * Loads usage/plan info and exposes subscribe/cancel mutations. Subscribing opens Razorpay
 * Checkout; the webhook (not Checkout's own callback) is what actually activates the
 * subscription, so success here just re-polls usage rather than assuming payment went through.
 * @returns The usage summary query, plus `subscribe` and `cancel` mutations.
 */
export function useBilling() {
  const usage = ReviewsHooks.useUsage();
  const queryClient = useQueryClient();

  const subscribe = useMutation({
    mutationFn: (input: CreateSubscriptionInput) => createSubscription(input),
    onSuccess: async (result) => {
      await openCheckout({ keyId: result.keyId, subscriptionId: result.subscriptionId });
      void queryClient.invalidateQueries({ queryKey: reviewsApi.usageKey });
    },
    onError: () => toast.error('Could not start checkout, please try again'),
  });

  const cancel = useMutation({
    mutationFn: cancelSubscription,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: reviewsApi.usageKey });
      toast.success('Subscription cancelled');
    },
    onError: () => toast.error('Could not cancel your subscription'),
  });

  return { usage, subscribe, cancel };
}
