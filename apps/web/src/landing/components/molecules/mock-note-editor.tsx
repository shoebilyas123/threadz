import type { ReactNode, Ref } from 'react';
import {
  SAMPLE_NOTE_INTRO,
  SAMPLE_NOTE_OUTRO,
  SAMPLE_NOTE_TITLE,
} from '../../constants/sample-note';

interface MockNoteEditorProps {
  /** Rendered in place of the reviewed sentence, so callers can wrap it in review chrome. */
  reviewedSentence?: ReactNode;
  /** Forwarded to the same relative container the real editor positions review chrome against. */
  containerRef?: Ref<HTMLDivElement>;
  /** Rendered as a sibling of the prose body, inside the same relative container. */
  overlay?: ReactNode;
}

/** Static recreation of the note editor's narrow, centered column — no toolbar, no autosave chip. */
export function MockNoteEditor({ reviewedSentence, containerRef, overlay }: MockNoteEditorProps) {
  return (
    <div className="mx-auto flex w-1/2 max-w-[570px] flex-col px-4 py-8">
      <p className="text-3xl font-semibold tracking-tight">{SAMPLE_NOTE_TITLE}</p>
      <div ref={containerRef} className="relative mt-6 flex-1">
        <div className="tiptap prose dark:prose-invert prose-sm max-w-none">
          <p>{SAMPLE_NOTE_INTRO}</p>
          {reviewedSentence ? <p>{reviewedSentence}</p> : null}
          <p>{SAMPLE_NOTE_OUTRO}</p>
        </div>
        {overlay}
      </div>
    </div>
  );
}
