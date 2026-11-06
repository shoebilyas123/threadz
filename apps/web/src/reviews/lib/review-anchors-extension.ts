import type { Editor } from '@tiptap/core';
import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';

export interface ReviewAnchor {
  reviewId: string;
  from: number;
  to: number;
  removed: boolean;
}

export interface PendingRange {
  from: number;
  to: number;
}

export interface ReviewAnchorsState {
  checkpoint: number;
  pending: PendingRange | null;
  anchors: ReviewAnchor[];
}

type Action =
  | { type: 'setCheckpoint'; pos: number }
  | { type: 'setPending'; range: PendingRange | null }
  | { type: 'addAnchor'; anchor: { reviewId: string; from: number; to: number } }
  | { type: 'seedAnchors'; anchors: { reviewId: string; from: number; to: number }[] };

export const reviewAnchorsPluginKey = new PluginKey<ReviewAnchorsState>('reviewAnchors');

function applyAction(state: ReviewAnchorsState, action: Action): ReviewAnchorsState {
  switch (action.type) {
    case 'setCheckpoint':
      return { ...state, checkpoint: action.pos };
    case 'setPending':
      return { ...state, pending: action.range };
    case 'addAnchor':
      return { ...state, anchors: [...state.anchors, { ...action.anchor, removed: false }] };
    case 'seedAnchors':
      return { ...state, anchors: action.anchors.map((anchor) => ({ ...anchor, removed: false })) };
  }
}

/**
 * Remaps the plugin's tracked positions through a document-changing transaction. `from`
 * sticks to the right and `to` sticks to the left, so typing exactly at an anchor's edges
 * grows the surrounding text rather than the anchor itself. A removed anchor stays pinned
 * at its single collapsed point instead of being remapped as a range.
 */
function remap(
  state: ReviewAnchorsState,
  tr: { mapping: { map: (pos: number, assoc?: -1 | 1) => number } },
): ReviewAnchorsState {
  const checkpoint = tr.mapping.map(state.checkpoint);
  const pending = state.pending
    ? { from: tr.mapping.map(state.pending.from, -1), to: tr.mapping.map(state.pending.to, 1) }
    : null;

  const anchors = state.anchors.map((anchor) => {
    if (anchor.removed) {
      const pos = tr.mapping.map(anchor.from);
      return { ...anchor, from: pos, to: pos };
    }
    const from = tr.mapping.map(anchor.from, -1);
    const to = tr.mapping.map(anchor.to, 1);
    return { ...anchor, from, to, removed: to <= from };
  });

  return { checkpoint, pending, anchors };
}

export const ReviewAnchorsExtension = Extension.create({
  name: 'reviewAnchors',

  addProseMirrorPlugins() {
    return [
      new Plugin<ReviewAnchorsState>({
        key: reviewAnchorsPluginKey,
        state: {
          init: (): ReviewAnchorsState => ({ checkpoint: 0, pending: null, anchors: [] }),
          apply(tr, value) {
            const mapped = tr.docChanged ? remap(value, tr) : value;
            const action = tr.getMeta(reviewAnchorsPluginKey) as Action | undefined;
            return action ? applyAction(mapped, action) : mapped;
          },
        },
        props: {
          decorations(state) {
            const pluginState = reviewAnchorsPluginKey.getState(state);
            const pending = pluginState?.pending;
            if (!pending || pending.to <= pending.from) return null;

            return DecorationSet.create(state.doc, [
              Decoration.inline(pending.from, pending.to, { class: 'review-pending-highlight' }),
            ]);
          },
        },
      }),
    ];
  },
});

/** Reads the review-anchors plugin's current state from a live editor. */
export function getReviewAnchorsState(editor: Editor): ReviewAnchorsState | undefined {
  return reviewAnchorsPluginKey.getState(editor.state);
}

/** Marks a range as currently being analyzed, driving the sky-blue highlight. Pass null to clear it. */
export function setPendingRange(editor: Editor, range: PendingRange | null): void {
  editor.view.dispatch(
    editor.state.tr.setMeta(reviewAnchorsPluginKey, { type: 'setPending', range }),
  );
}

/** Records a saved review's anchor so its comment can be positioned and tracked through edits. */
export function addReviewAnchor(
  editor: Editor,
  anchor: { reviewId: string; from: number; to: number },
): void {
  editor.view.dispatch(
    editor.state.tr.setMeta(reviewAnchorsPluginKey, { type: 'addAnchor', anchor }),
  );
}

/** Moves the auto-review checkpoint to a new document position. */
export function setReviewCheckpoint(editor: Editor, pos: number): void {
  editor.view.dispatch(
    editor.state.tr.setMeta(reviewAnchorsPluginKey, { type: 'setCheckpoint', pos }),
  );
}

/** Seeds anchors restored from the server (on note load) at their last-saved positions. */
export function seedReviewAnchors(
  editor: Editor,
  anchors: { reviewId: string; from: number; to: number }[],
): void {
  editor.view.dispatch(
    editor.state.tr.setMeta(reviewAnchorsPluginKey, { type: 'seedAnchors', anchors }),
  );
}
