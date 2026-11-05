export const FREE_UNITS_PER_CYCLE = 30;
export const PAID_UNITS_PER_CYCLE = 3000;

export const SUBSCRIPTION_INTERVALS = ['MONTHLY', 'YEARLY'] as const;

export const CURRENCIES = ['INR', 'USD'] as const;

export const INR_TIMEZONE = 'Asia/Kolkata';

export const PRICES = {
  INR: { MONTHLY: 19900, YEARLY: 179900 },
  USD: { MONTHLY: 500, YEARLY: 4800 },
} as const;
