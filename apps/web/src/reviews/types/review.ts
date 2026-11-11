import type { ReviewKind, ReviewType } from '@brainstormer/shared';

export interface ReviewOutputPayload {
  factCheck: string[];
  misleading: string[];
  wrongAssumptions: string[];
  summary: string;
}

export interface AskOutputPayload {
  answer: string[];
  summary: string;
}

export interface ReviewRecord {
  id: string;
  kind: ReviewKind;
  source: string;
  anchorFrom: number;
  anchorTo: number;
  reviewedText: string;
  question: string | null;
  output: ReviewOutputPayload | AskOutputPayload;
  createdAt: string;
}

export interface CreateReviewInput {
  noteId: string;
  kind: 'AUTO' | 'MANUAL';
  anchorFrom: number;
  anchorTo: number;
  text: string;
  types: ReviewType[];
}

export interface CreateAskInput {
  noteId: string;
  kind: 'ASK';
  anchorFrom: number;
  anchorTo: number;
  text: string;
  question: string;
}

export interface CreateReviewResult {
  review: ReviewRecord | null;
  summary: string;
}

// The "local" variants carry an `output` the browser already computed by calling the user's own
// local BYO provider directly - the server only re-validates and saves it, never calls an LLM.
export interface CreateLocalReviewInput {
  noteId: string;
  kind: 'AUTO' | 'MANUAL';
  anchorFrom: number;
  anchorTo: number;
  text: string;
  types: ReviewType[];
  output: ReviewOutputPayload;
}

export interface CreateLocalAskInput {
  noteId: string;
  kind: 'ASK';
  anchorFrom: number;
  anchorTo: number;
  text: string;
  question: string;
  output: AskOutputPayload;
}

export type ReviewCostZone = 'run' | 'confirm' | 'upgrade';
