import { BillingSettings } from '../components/organisms/billing-settings';

export default function BillingSettingsPage() {
  return (
    <div className="mx-auto w-full max-w-2xl space-y-6 px-4 py-10">
      <h1 className="text-2xl font-semibold tracking-tight">Billing</h1>
      <BillingSettings />
    </div>
  );
}
