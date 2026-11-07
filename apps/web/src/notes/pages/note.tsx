import { components as reviews } from '@/reviews';
import { api as workspaceApi } from '@/workspace';
import { useQueryClient } from '@tanstack/react-query';
import type { Editor as TiptapEditor } from '@tiptap/react';
import { useRef, useState } from 'react';
import { useParams } from 'react-router';
import { toast } from 'sonner';
import { noteKey } from '../api/notes';
import { EditorToolbar } from '../components/organisms/editor-toolbar';
import { NoteEditor } from '../components/organisms/note-editor';
import { NoteTitleInput } from '../components/molecules/note-title-input';
import { VersionConflictBanner } from '../components/molecules/version-conflict-banner';
import { useAutosave } from '../hooks/use-autosave';
import { useNote } from '../hooks/use-note';
import type { NoteDetail } from '../types/note';

export default function NotePage() {
  const { noteId } = useParams<{ noteId: string }>();
  const query = useNote(noteId ?? '');

  if (!noteId || query.isPending) return <NoteSkeleton />;
  if (query.isError || !query.data) return <NoteNotFound />;

  return <NoteWorkspace key={noteId} noteId={noteId} note={query.data} />;
}

function NoteWorkspace({ noteId, note }: { noteId: string; note: NoteDetail }) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState(note.name);
  const [editor, setEditor] = useState<TiptapEditor | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const editorContainerRef = useRef<HTMLDivElement | null>(null);

  const autosave = useAutosave({
    noteId,
    initialVersion: note.version,
    initialContent: note.content,
  });

  const handleRename = async (name: string) => {
    const previous = title;
    setTitle(name);
    try {
      await autosave.renameNote(name);
      queryClient.setQueryData<NoteDetail>(noteKey(noteId), (current) =>
        current ? { ...current, name } : current,
      );
      void queryClient.invalidateQueries({ queryKey: workspaceApi.treeKey });
    } catch {
      toast.error('Could not rename the note');
      setTitle(previous);
    }
  };

  const handleReload = async () => {
    await queryClient.invalidateQueries({ queryKey: noteKey(noteId) });
    const fresh = queryClient.getQueryData<NoteDetail>(noteKey(noteId));
    if (fresh) {
      setTitle(fresh.name);
      autosave.applyServerSnapshot(fresh.version, fresh.content);
    }
    setResetKey((key) => key + 1);
  };

  return (
    <div className="mx-auto flex min-h-full w-full flex-col px-4 py-8 sm:px-6 md:w-[90%] md:max-w-[570px] md:px-0 gutters:w-1/2 gutters:max-w-[570px]">
      {autosave.status === 'conflict' ? (
        <VersionConflictBanner onReload={() => void handleReload()} />
      ) : null}

      <NoteTitleInput value={title} onCommit={(name) => void handleRename(name)} />

      <div ref={editorContainerRef} className="relative mt-6 flex-1">
        <NoteEditor
          key={resetKey}
          initialContent={note.content}
          onChange={autosave.scheduleSave}
          onEditor={setEditor}
        />
        <reviews.NoteReviews
          editor={editor}
          noteId={noteId}
          reviewCheckpoint={note.reviewCheckpoint}
          reviewSummary={note.reviewSummary}
          containerRef={editorContainerRef}
        />
      </div>

      <EditorToolbar editor={editor} />
    </div>
  );
}

function NoteSkeleton() {
  return (
    <div className="mx-auto w-full max-w-2xl space-y-4 px-6 py-10">
      <div className="bg-muted h-9 w-2/3 animate-pulse rounded-sm" />
      <div className="bg-muted h-4 w-full animate-pulse rounded-sm" />
      <div className="bg-muted h-4 w-5/6 animate-pulse rounded-sm" />
    </div>
  );
}

function NoteNotFound() {
  return (
    <div className="flex min-h-[60dvh] flex-col items-center justify-center gap-2 px-4 text-center">
      <p className="text-muted-foreground text-sm">
        This note could not be found. It may have been deleted.
      </p>
    </div>
  );
}
