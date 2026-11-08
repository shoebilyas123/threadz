import { useQuery } from '@tanstack/react-query';
import { billingHistoryKey, fetchBillingHistory } from '../api/billing';

/**
 * Loads the signed-in user's subscription history, one entry per subscribe/cancel cycle.
 * @returns The history query.
 */
export function useBillingHistory() {
  return useQuery({ queryKey: billingHistoryKey, queryFn: fetchBillingHistory });
}
