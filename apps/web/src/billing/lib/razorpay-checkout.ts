import { APP_NAME } from '@brainstormer/shared';

const CHECKOUT_SCRIPT_URL = 'https://checkout.razorpay.com/v1/checkout.js';

export interface RazorpayPaymentResponse {
  razorpay_payment_id: string;
  razorpay_subscription_id: string;
  razorpay_signature: string;
}

interface RazorpayCheckoutOptions {
  key: string;
  subscription_id: string;
  name: string;
  handler: (response: RazorpayPaymentResponse) => void;
  modal: { ondismiss: () => void };
}

interface RazorpayCheckoutInstance {
  open: () => void;
}

interface RazorpayWindow {
  Razorpay?: new (options: RazorpayCheckoutOptions) => RazorpayCheckoutInstance;
}

let scriptPromise: Promise<void> | null = null;

function loadCheckoutScript(): Promise<void> {
  scriptPromise ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = CHECKOUT_SCRIPT_URL;
    script.addEventListener('load', () => resolve());
    script.addEventListener('error', () =>
      reject(new Error('Could not load the payment checkout script')),
    );
    document.body.appendChild(script);
  });
  return scriptPromise;
}

/**
 * Opens Razorpay's Checkout modal for an already-created subscription. Resolves with the
 * payment response once Checkout's `handler` fires, or `null` if the modal is dismissed
 * without paying. The caller should confirm the payment with the server for instant
 * feedback - the webhook remains the authoritative fallback either way.
 * @param params The Razorpay key ID to render with, and the subscription to pay for.
 */
export async function openCheckout(params: {
  keyId: string;
  subscriptionId: string;
}): Promise<RazorpayPaymentResponse | null> {
  await loadCheckoutScript();
  const Razorpay = (window as RazorpayWindow).Razorpay;
  if (!Razorpay) throw new Error('Could not load the payment checkout script');

  return new Promise((resolve) => {
    const checkout = new Razorpay({
      key: params.keyId,
      subscription_id: params.subscriptionId,
      name: APP_NAME,
      handler: (response) => resolve(response),
      modal: { ondismiss: () => resolve(null) },
    });
    checkout.open();
  });
}
