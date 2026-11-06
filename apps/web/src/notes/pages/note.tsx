import { components } from '@/globals';
import { FileText } from 'lucide-react';
import { useParams } from 'react-router';
import { useNote } from '../hooks/use-note';

export default function NotePage() {
  const { noteId } = useParams<{ noteId: string }>();
  const { data: note, isPending, isError } = useNote(noteId ?? '');

  if (isPending) {
    return (
      <div className="mx-auto max-w-2xl space-y-3 px-6 py-10">
        <components.Skeleton className="h-8 w-2/3" />
        <components.Skeleton className="h-4 w-full" />
        <components.Skeleton className="h-4 w-5/6" />
      </div>
    );
  }

  if (isError || !note) {
    return (
      <div className="flex min-h-[60dvh] flex-col items-center justify-center gap-2 px-4 text-center">
        <p className="text-muted-foreground text-sm">
          This note could not be found. It may have been deleted.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-6 py-10">
      <div className="flex items-center gap-3">
        <span className="bg-review-analyzing text-primary inline-flex size-9 items-center justify-center rounded-xl">
          <FileText className="size-4" />
        </span>
        <h1 className="text-xl font-semibold tracking-tight">{note.name}</h1>
      </div>

      <p className="text-muted-foreground text-sm">
        The writing canvas and AI review arrive in the next phase. This note currently has{' '}
        {note.content.length === 0 ? 'no' : note.content.length} characters of content.
      </p>
    </div>
  );
}
