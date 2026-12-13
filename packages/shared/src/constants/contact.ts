export const CONTACT_CATEGORIES = ['BUG', 'FEEDBACK', 'OTHER'] as const;

export const CONTACT_CATEGORY_LABELS: Record<(typeof CONTACT_CATEGORIES)[number], string> = {
  BUG: 'Something is broken',
  FEEDBACK: 'Feedback',
  OTHER: 'Something else',
};

export const CONTACT_MESSAGE_LIMIT = 3;
export const CONTACT_MESSAGE_WINDOW_HOURS = 24;
