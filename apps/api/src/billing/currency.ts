import { CURRENCIES, type Currency } from '@brainstormer/shared';

/**
 * Resolves the currency to charge a user in, from their country code.
 * @param country A two-letter country code (e.g. from `CF-IPCountry`), or undefined.
 * @returns `INR` for India, `USD` otherwise.
 */
export function currencyForCountry(country: string | undefined): Currency {
  return country?.toUpperCase() === 'IN' ? 'INR' : 'USD';
}

/**
 * Validates a string against the known currencies, instead of casting it.
 * @param value The value to check.
 * @returns The matching `Currency`, or `null` if it isn't one.
 */
export function toCurrency(value: string): Currency | null {
  const upper = value.toUpperCase();
  return (CURRENCIES as readonly string[]).includes(upper) ? (upper as Currency) : null;
}
