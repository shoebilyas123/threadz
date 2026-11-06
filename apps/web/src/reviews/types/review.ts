import type { ReviewKind, ReviewType } from '@brainstormer/shared';

export interface ReviewOutputPayload {
  factCheck: string[];
  misleading: string[];
  wrongAssumptions: string[];
  suggestions: string[];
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
