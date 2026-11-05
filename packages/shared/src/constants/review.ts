export const REVIEW_TYPES = ['FACT_CHECK', 'MISLEADING', 'WRONG_ASSUMPTION', 'SUGGESTION'] as const;

export const REVIEW_TYPE_LABELS = {
  FACT_CHECK: 'Fact check',
  MISLEADING: 'Misleading statements',
  WRONG_ASSUMPTION: 'Wrong assumptions',
  SUGGESTION: 'Suggestions',
} as const;

export const REVIEW_MODES = ['AUTO', 'MANUAL'] as const;

export const REVIEW_KINDS = ['AUTO', 'MANUAL', 'ASK'] as const;

export const REVIEW_SOURCES = ['BUILT_IN', 'BYO_CLOUD', 'BYO_LOCAL'] as const;

export const REVIEW_INTERVAL_MIN_SEC = 10;
export const REVIEW_INTERVAL_MAX_SEC = 600;
export const REVIEW_INTERVAL_DEFAULT_SEC = 30;

export const AUTO_REVIEW_MIN_NEW_WORDS = 10;

export const WORDS_PER_UNIT = 256;
export const MANUAL_REVIEW_WORD_LIMIT = 256;

export const NOTE_SUMMARY_MAX_WORDS = 150;
