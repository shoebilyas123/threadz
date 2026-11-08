import { useQuery } from '@tanstack/react-query';
import { fetchPricing, pricingKey } from '../api/billing';

/**
 * Loads the currency and prices the server will charge the signed-in user, resolved from
 * their country.
 * @returns The pricing query.
 */
export function usePricing() {
  return useQuery({ queryKey: pricingKey, queryFn: fetchPricing });
}
