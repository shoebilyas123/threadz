export const CONTACT_CATEGORIES = ['BUG', 'BILLING', 'FEEDBACK', 'OTHER'] as const;

export const CONTACT_CATEGORY_LABELS: Record<(typeof CONTACT_CATEGORIES)[number], string> = {
  BUG: 'Something is broken',
  BILLING: 'Billing question',
  FEEDBACK: 'Feedback',
  OTHER: 'Something else',
};

export const CONTACT_MESSAGE_LIMIT = 3;
export const CONTACT_MESSAGE_WINDOW_HOURS = 24;
