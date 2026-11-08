import type { types as reviewTypes } from '@/reviews';

export const SAMPLE_FACT_CHECK: reviewTypes.ReviewRecord = {
  id: 'sample-fact-check',
  kind: 'AUTO',
  source: 'BUILT_IN',
  anchorFrom: 0,
  anchorTo: 0,
  reviewedText: '',
  question: null,
  output: {
    factCheck: [
      "The 40% figure isn't in any note from the last launch — worth double-checking before it goes in a plan.",
    ],
    misleading: [],
    wrongAssumptions: [
      "Assumes the same channels and audience size as last time, which the plan doesn't establish.",
    ],
    summary: '',
  },
  createdAt: '2026-11-09T15:42:00.000Z',
};

export const SAMPLE_ASK: reviewTypes.ReviewRecord = {
  id: 'sample-ask',
  kind: 'ASK',
  source: 'BUILT_IN',
  anchorFrom: 0,
  anchorTo: 0,
  reviewedText: '',
  question: "Does this match Q2's numbers?",
  output: {
    answer: ["Q2's launch note recorded a 12% bump, not 40% — worth reconciling the two."],
    summary: '',
  },
  createdAt: '2026-11-09T15:43:00.000Z',
};
