import type { Editor } from '@tiptap/core';
import { useContext, useEffect } from 'react';
import { ActiveEditorContext } from './active-editor-context';

/**
 * Reads the Tiptap editor instance registered by the currently open note page.
 * @returns The active editor, or null when no note is open (e.g. the workspace home page).
 */
export function useActiveEditor(): Editor | null {
  return useContext(ActiveEditorContext)?.editor ?? null;
}

/**
 * Registers a note page's live editor instance as the active one, for the navbar to read.
 * Clears itself on unmount, so navigating away hides editor-specific navbar controls.
 * @param editor The note page's current editor instance, or null while it isn't mounted yet.
 */
export function useRegisterActiveEditor(editor: Editor | null): void {
  const setEditor = useContext(ActiveEditorContext)?.setEditor;

  useEffect(() => {
    setEditor?.(editor);
    return () => setEditor?.(null);
  }, [editor, setEditor]);
}
