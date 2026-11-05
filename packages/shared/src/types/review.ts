import type {
  REVIEW_KINDS,
  REVIEW_MODES,
  REVIEW_SOURCES,
  REVIEW_TYPES,
} from '../constants/review.js';

export type ReviewType = (typeof REVIEW_TYPES)[number];
export type ReviewMode = (typeof REVIEW_MODES)[number];
export type ReviewKind = (typeof REVIEW_KINDS)[number];
export type ReviewSource = (typeof REVIEW_SOURCES)[number];

export interface ReviewSettings {
  mode: ReviewMode;
  intervalSec: number;
  types: ReviewType[];
}
