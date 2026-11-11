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

export interface ReviewPromptParts {
  contextBlocks: string[];
  task: string;
}

export interface ReviewPromptContext {
  noteSummary: string | null;
  priorBlocks?: string[];
  priorFindings?: string[];
}

export interface ReviewPromptInput extends ReviewPromptContext {
  text: string;
  types: ReviewType[];
}

export interface AskPromptInput extends Omit<ReviewPromptContext, 'priorFindings'> {
  text: string;
  question: string;
}

export interface ReviewSettings {
  mode: ReviewMode;
  intervalSec: number;
  types: ReviewType[];
}
