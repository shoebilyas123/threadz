export interface NoteSummary {
  id: string;
  name: string;
  folderId: string;
  version: number;
}

export interface NoteDetail extends NoteSummary {
  content: string;
  reviewCheckpoint: number;
  reviewSummary: string | null;
}
