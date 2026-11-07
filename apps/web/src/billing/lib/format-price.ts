import type { Currency } from '@brainstormer/shared';

const LOCALES: Record<Currency, string> = { INR: 'en-IN', USD: 'en-US' };

/**
 * Formats a smallest-unit amount (paise/cents) as a currency string.
 * @param amountInSmallestUnit The amount in paise (INR) or cents (USD), e.g. `19900`.
 * @param currency The currency to format in.
 * @returns A localized currency string, e.g. "₹199".
 */
export function formatPrice(amountInSmallestUnit: number, currency: Currency): string {
  return new Intl.NumberFormat(LOCALES[currency], {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amountInSmallestUnit / 100);
}
