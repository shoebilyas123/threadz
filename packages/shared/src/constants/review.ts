export const REVIEW_TYPES = ['FACT_CHECK', 'MISLEADING', 'WRONG_ASSUMPTION'] as const;

export const REVIEW_TYPE_LABELS = {
  FACT_CHECK: 'Fact check',
  MISLEADING: 'Misleading statements',
  WRONG_ASSUMPTION: 'Wrong assumptions',
} as const;

export const REVIEW_MODES = ['AUTO', 'MANUAL'] as const;

export const REVIEW_KINDS = ['AUTO', 'MANUAL', 'ASK'] as const;

export const REVIEW_SOURCES = ['BUILT_IN', 'BYO_CLOUD', 'BYO_LOCAL'] as const;

export const REVIEW_ERROR_CODES = {
  UNAVAILABLE: 'REVIEW_UNAVAILABLE',
  NOT_CONFIGURED: 'REVIEW_NOT_CONFIGURED',
} as const;

export const REVIEW_INTERVAL_MIN_SEC = 5;
export const REVIEW_INTERVAL_MAX_SEC = 600;
export const REVIEW_INTERVAL_DEFAULT_SEC = 30;

export const AUTO_REVIEW_MIN_NEW_WORDS = 10;

export const AUTO_REVIEW_IDLE_RESET_MS = 2000;

export const REVIEW_CONTEXT_MAX_WORDS = 4000;
export const REVIEW_CONTEXT_MAX_WORDS_LOCAL = 1000;
export const REVIEW_DEDUP_MAX_FINDINGS = 40;

export const WORDS_PER_UNIT = 120;

export const NOTE_SUMMARY_MAX_WORDS = 150;
