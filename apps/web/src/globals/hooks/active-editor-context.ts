import type { Editor } from '@tiptap/core';
import { createContext } from 'react';

export interface ActiveEditorContextValue {
  editor: Editor | null;
  setEditor: (editor: Editor | null) => void;
}

export const ActiveEditorContext = createContext<ActiveEditorContextValue | null>(null);
