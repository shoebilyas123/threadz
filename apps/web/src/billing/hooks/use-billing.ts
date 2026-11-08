import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Hooks as ReviewsHooks, api as reviewsApi } from '@/reviews';
import {
  type CreateSubscriptionInput,
  billingHistoryKey,
  cancelSubscription,
  confirmPayment,
  createSubscription,
} from '../api/billing';
import { openCheckout } from '../lib/razorpay-checkout';

/**
 * Loads usage/plan info and exposes subscribe/cancel mutations. Subscribing opens Razorpay
 * Checkout, then confirms the payment with the server for instant feedback; the webhook
 * remains the authoritative fallback if confirmation fails or the tab closes first. Cancelling
 * defers to the end of the current billing period rather than ending access immediately.
 * @returns The usage summary query, plus `subscribe` and `cancel` mutations.
 */
export function useBilling() {
  const usage = ReviewsHooks.useUsage();
  const queryClient = useQueryClient();

  const invalidateBilling = () => {
    void queryClient.invalidateQueries({ queryKey: reviewsApi.usageKey });
    void queryClient.invalidateQueries({ queryKey: billingHistoryKey });
  };

  const subscribe = useMutation({
    mutationFn: (input: CreateSubscriptionInput) => createSubscription(input),
    onSuccess: async (result) => {
      try {
        const payment = await openCheckout({
          keyId: result.keyId,
          subscriptionId: result.subscriptionId,
        });
        if (!payment) return;

        try {
          await confirmPayment({
            razorpayPaymentId: payment.razorpay_payment_id,
            razorpaySubscriptionId: payment.razorpay_subscription_id,
            razorpaySignature: payment.razorpay_signature,
          });
          toast.success('Payment confirmed');
        } catch {
          toast.error('Could not confirm payment immediately - it will be verified shortly');
        }
      } finally {
        invalidateBilling();
      }
    },
    onError: () => toast.error('Could not start checkout, please try again'),
  });

  const cancel = useMutation({
    mutationFn: cancelSubscription,
    onSuccess: () => {
      invalidateBilling();
      toast.success("Subscription cancelled - you'll keep access until your period ends");
    },
    onError: () => toast.error('Could not cancel your subscription'),
  });

  return { usage, subscribe, cancel };
}
