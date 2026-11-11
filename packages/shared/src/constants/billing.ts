export const FREE_UNITS_PER_CYCLE = 16;
export const PAID_UNITS_PER_CYCLE = 516;
export const UNIT_OVERAGE_BUFFER = 6;

export const SUBSCRIPTION_INTERVALS = ['MONTHLY', 'YEARLY'] as const;

export const CURRENCIES = ['INR', 'USD'] as const;

export const PRICES = {
  INR: { MONTHLY: 19900, YEARLY: 179900 },
  USD: { MONTHLY: 500, YEARLY: 4800 },
} as const;
