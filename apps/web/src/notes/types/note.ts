export interface NoteSummary {
  id: string;
  name: string;
  folderId: string | null;
  version: number;
}

export interface NoteDetail extends NoteSummary {
  content: string;
  reviewCheckpoint: number;
  reviewSummary: string | null;
}
