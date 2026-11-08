import { describe, expect, it } from 'vitest';
import { currencyForCountry, toCurrency } from './currency.js';

describe('currencyForCountry', () => {
  it.each([
    ['IN', 'INR'],
    ['in', 'INR'],
    ['US', 'USD'],
    ['GB', 'USD'],
    ['XX', 'USD'],
    ['', 'USD'],
    [undefined, 'USD'],
  ])('resolves %s to %s', (country, expected) => {
    expect(currencyForCountry(country)).toBe(expected);
  });
});

describe('toCurrency', () => {
  it.each([
    ['INR', 'INR'],
    ['inr', 'INR'],
    ['USD', 'USD'],
    ['usd', 'USD'],
  ])('accepts %s as %s', (value, expected) => {
    expect(toCurrency(value)).toBe(expected);
  });

  it.each(['EUR', 'garbage', ''])('rejects %s', (value) => {
    expect(toCurrency(value)).toBeNull();
  });
});
