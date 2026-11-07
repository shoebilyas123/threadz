const CHECKOUT_SCRIPT_URL = 'https://checkout.razorpay.com/v1/checkout.js';

interface RazorpayCheckoutOptions {
  key: string;
  subscription_id: string;
  name: string;
  handler: () => void;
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
 * Opens Razorpay's Checkout modal for an already-created subscription. Resolves once the
 * modal is dismissed, whether the payment succeeded or not - the webhook is what actually
 * activates the subscription, so the caller just re-polls usage afterwards.
 * @param params The Razorpay key ID to render with, and the subscription to pay for.
 */
export async function openCheckout(params: {
  keyId: string;
  subscriptionId: string;
}): Promise<void> {
  await loadCheckoutScript();
  const Razorpay = (window as RazorpayWindow).Razorpay;
  if (!Razorpay) throw new Error('Could not load the payment checkout script');

  return new Promise((resolve) => {
    const checkout = new Razorpay({
      key: params.keyId,
      subscription_id: params.subscriptionId,
      name: 'Brainstormer',
      handler: () => resolve(),
      modal: { ondismiss: () => resolve() },
    });
    checkout.open();
  });
}
