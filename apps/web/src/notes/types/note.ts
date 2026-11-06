export interface NoteDetail {
  id: string;
  name: string;
  folderId: string;
  version: number;
  content: string;
  reviewCheckpoint: number;
  reviewSummary: string | null;
}
