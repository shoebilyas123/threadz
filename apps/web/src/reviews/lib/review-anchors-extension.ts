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

export interface EmptyResult {
  to: number;
}

export interface ReviewAnchorsState {
  checkpoint: number;
  pending: PendingRange | null;
  emptyResult: EmptyResult | null;
  anchors: ReviewAnchor[];
}

type Action =
  | { type: 'setCheckpoint'; pos: number }
  | { type: 'setPending'; range: PendingRange | null }
  | { type: 'setEmptyResult'; result: EmptyResult | null }
  | { type: 'addAnchor'; anchor: { reviewId: string; from: number; to: number } }
  | { type: 'seedAnchors'; anchors: { reviewId: string; from: number; to: number }[] };

export const reviewAnchorsPluginKey = new PluginKey<ReviewAnchorsState>('reviewAnchors');

function applyAction(state: ReviewAnchorsState, action: Action): ReviewAnchorsState {
  switch (action.type) {
    case 'setCheckpoint':
      return { ...state, checkpoint: action.pos };
    case 'setPending':
      return { ...state, pending: action.range };
    case 'setEmptyResult':
      return { ...state, emptyResult: action.result };
    case 'addAnchor':
      return { ...state, anchors: [...state.anchors, { ...action.anchor, removed: false }] };
    case 'seedAnchors':
      return {
        ...state,
        anchors: action.anchors.map((anchor) => ({
          ...anchor,
          removed: anchor.to <= anchor.from,
        })),
      };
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
  // assoc: -1 pins the checkpoint to the left of an insertion made exactly at its position -
  // which is always true right after a scan, since it's set to the doc's end and the next
  // keystrokes land there. Without it (the default assoc: 1), the checkpoint would silently
  // drift forward with every later keystroke and never again see new text to scan.
  const checkpoint = tr.mapping.map(state.checkpoint, -1);
  const pending = state.pending
    ? { from: tr.mapping.map(state.pending.from, 1), to: tr.mapping.map(state.pending.to, -1) }
    : null;
  const emptyResult = state.emptyResult ? { to: tr.mapping.map(state.emptyResult.to, -1) } : null;

  const anchors = state.anchors.map((anchor) => {
    if (anchor.removed) {
      const pos = tr.mapping.map(anchor.from, -1);
      return { ...anchor, from: pos, to: pos };
    }
    const from = tr.mapping.map(anchor.from, 1);
    const to = tr.mapping.map(anchor.to, -1);
    if (to <= from) {
      const pinned = Math.min(from, to);
      return { ...anchor, from: pinned, to: pinned, removed: true };
    }
    return { ...anchor, from, to, removed: false };
  });

  return { checkpoint, pending, emptyResult, anchors };
}

export const ReviewAnchorsExtension = Extension.create({
  name: 'reviewAnchors',

  addProseMirrorPlugins() {
    return [
      new Plugin<ReviewAnchorsState>({
        key: reviewAnchorsPluginKey,
        state: {
          init: (): ReviewAnchorsState => ({
            checkpoint: 0,
            pending: null,
            emptyResult: null,
            anchors: [],
          }),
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

/** Marks a range as currently being analyzed, driving the highlight. Pass null to clear it. */
export function setPendingRange(editor: Editor, range: PendingRange | null): void {
  editor.view.dispatch(
    editor.state.tr.setMeta(reviewAnchorsPluginKey, { type: 'setPending', range }),
  );
}

/** Marks where a scan just finished with no findings, driving the "All good here!" badge. */
export function setEmptyResult(editor: Editor, result: EmptyResult | null): void {
  editor.view.dispatch(
    editor.state.tr.setMeta(reviewAnchorsPluginKey, { type: 'setEmptyResult', result }),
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

/**
 * Seeds anchors restored from the server (on note load) at their last-saved positions. Clamped
 * against the freshly-loaded doc's size, since a note edited (and shortened) in a prior session
 * can leave a stale `anchorTo` past the current document's end - seeding that unclamped would
 * crash the first `coordsAtPos` call made against it.
 */
export function seedReviewAnchors(
  editor: Editor,
  anchors: { reviewId: string; from: number; to: number }[],
): void {
  const docSize = editor.state.doc.content.size;
  const clamped = anchors.map((anchor) => ({
    ...anchor,
    from: Math.min(anchor.from, docSize),
    to: Math.min(anchor.to, docSize),
  }));
  editor.view.dispatch(
    editor.state.tr.setMeta(reviewAnchorsPluginKey, { type: 'seedAnchors', anchors: clamped }),
  );
}
