import { Editor } from '@tiptap/core';
import { Document } from '@tiptap/extension-document';
import { Paragraph } from '@tiptap/extension-paragraph';
import { Text } from '@tiptap/extension-text';
import { Selection } from '@tiptap/pm/state';
import { afterEach, describe, expect, it } from 'vitest';
import {
  ReviewAnchorsExtension,
  addReviewAnchor,
  getReviewAnchorsState,
  seedReviewAnchors,
  setEmptyResult,
  setPendingRange,
  setReviewCheckpoint,
} from './review-anchors-extension';

let editor: Editor | undefined;

function createEditor(content: string): Editor {
  editor = new Editor({
    extensions: [Document, Paragraph, Text, ReviewAnchorsExtension],
    content: `<p>${content}</p>`,
  });
  return editor;
}

afterEach(() => {
  editor?.destroy();
  editor = undefined;
});

describe('ReviewAnchorsExtension - checkpoint', () => {
  it('starts at 0 and moves to wherever setReviewCheckpoint sets it', () => {
    const e = createEditor('Hello world');
    expect(getReviewAnchorsState(e)?.checkpoint).toBe(0);

    setReviewCheckpoint(e, 6);
    expect(getReviewAnchorsState(e)?.checkpoint).toBe(6);
  });

  it('shifts forward when text is inserted before it', () => {
    const e = createEditor('Hello world');
    setReviewCheckpoint(e, 6);

    e.chain().setTextSelection(1).insertContent('Hi! ').run();

    expect(getReviewAnchorsState(e)?.checkpoint).toBe(6 + 'Hi! '.length);
  });

  it('does not advance when text is typed exactly at the checkpoint (cursor-reachable doc end)', () => {
    // Regression test: after a scan, the checkpoint sits at the doc's cursor-reachable end
    // (Selection.atEnd, not the raw doc.content.size - that points past the last node's
    // closing boundary, a position text can never actually land on), and the next keystrokes
    // land at that exact position. Auto review must still see that new text on the next tick
    // instead of the checkpoint silently drifting forward with it.
    const e = createEditor('Hello world');
    const end = Selection.atEnd(e.state.doc).to;
    setReviewCheckpoint(e, end);

    e.chain().setTextSelection(end).insertContent(' More text').run();

    expect(getReviewAnchorsState(e)?.checkpoint).toBe(end);
  });
});

describe('ReviewAnchorsExtension - pending highlight', () => {
  it('is null until set, and clears when set back to null', () => {
    const e = createEditor('Hello world');
    expect(getReviewAnchorsState(e)?.pending).toBeNull();

    setPendingRange(e, { from: 1, to: 6 });
    expect(getReviewAnchorsState(e)?.pending).toEqual({ from: 1, to: 6 });

    setPendingRange(e, null);
    expect(getReviewAnchorsState(e)?.pending).toBeNull();
  });

  it('grows when text is inserted in the middle of the pending range', () => {
    const e = createEditor('Hello world');
    setPendingRange(e, { from: 1, to: 12 });

    e.chain().setTextSelection(6).insertContent('there ').run();

    const pending = getReviewAnchorsState(e)?.pending;
    expect(pending).toEqual({ from: 1, to: 18 });
  });

  it('does not grow when text is typed exactly at the end of the pending range', () => {
    const e = createEditor('Hello world');
    setPendingRange(e, { from: 1, to: 12 });

    e.chain().setTextSelection(12).insertContent(' more').run();

    expect(getReviewAnchorsState(e)?.pending).toEqual({ from: 1, to: 12 });
  });
});

describe('ReviewAnchorsExtension - empty result', () => {
  it('is null until set, and clears when set back to null', () => {
    const e = createEditor('Hello world');
    expect(getReviewAnchorsState(e)?.emptyResult).toBeNull();

    setEmptyResult(e, { to: 6 });
    expect(getReviewAnchorsState(e)?.emptyResult).toEqual({ to: 6 });

    setEmptyResult(e, null);
    expect(getReviewAnchorsState(e)?.emptyResult).toBeNull();
  });

  it('shifts forward when text is inserted before it', () => {
    const e = createEditor('Hello world');
    setEmptyResult(e, { to: 6 });

    e.chain().setTextSelection(1).insertContent('Hi! ').run();

    expect(getReviewAnchorsState(e)?.emptyResult).toEqual({ to: 6 + 'Hi! '.length });
  });
});

describe('ReviewAnchorsExtension - saved anchors', () => {
  it('tracks a newly added anchor at the given range', () => {
    const e = createEditor('Hello world');
    addReviewAnchor(e, { reviewId: 'r1', from: 1, to: 6 });

    expect(getReviewAnchorsState(e)?.anchors).toEqual([
      { reviewId: 'r1', from: 1, to: 6, removed: false },
    ]);
  });

  it('shifts an anchor when text is added before it, keeping its own range intact', () => {
    const e = createEditor('Hello world');
    addReviewAnchor(e, { reviewId: 'r1', from: 7, to: 12 }); // "world"

    e.chain().setTextSelection(1).insertContent('Oh, ').run();

    const anchor = getReviewAnchorsState(e)?.anchors[0];
    expect(anchor).toMatchObject({ from: 7 + 4, to: 12 + 4, removed: false });
  });

  it('is unaffected by edits after it', () => {
    const e = createEditor('Hello world');
    addReviewAnchor(e, { reviewId: 'r1', from: 1, to: 6 }); // "Hello"

    e.chain().setTextSelection(12).insertContent('!').run();

    expect(getReviewAnchorsState(e)?.anchors[0]).toMatchObject({ from: 1, to: 6, removed: false });
  });

  it('grows when text is typed inside the anchored range', () => {
    const e = createEditor('Hello world');
    addReviewAnchor(e, { reviewId: 'r1', from: 1, to: 6 }); // "Hello"

    e.chain().setTextSelection(3).insertContent('XX').run(); // inside "Hello"

    expect(getReviewAnchorsState(e)?.anchors[0]).toMatchObject({
      from: 1,
      to: 8,
      removed: false,
    });
  });

  it('shrinks but survives when part of the anchored text is deleted', () => {
    const e = createEditor('Hello world');
    addReviewAnchor(e, { reviewId: 'r1', from: 1, to: 6 }); // "Hello"

    e.chain().deleteRange({ from: 2, to: 4 }).run(); // delete "el"

    expect(getReviewAnchorsState(e)?.anchors[0]).toMatchObject({
      from: 1,
      to: 4,
      removed: false,
    });
  });

  it('marks an anchor removed, pinned at the deletion point, when its text is fully deleted', () => {
    const e = createEditor('Hello world');
    addReviewAnchor(e, { reviewId: 'r1', from: 1, to: 6 }); // "Hello"

    e.chain().deleteRange({ from: 1, to: 6 }).run();

    const anchor = getReviewAnchorsState(e)?.anchors[0];
    expect(anchor?.removed).toBe(true);
    expect(anchor?.from).toBe(anchor?.to);
  });

  it('keeps a removed anchor pinned at the same point through further edits', () => {
    const e = createEditor('Hello world');
    addReviewAnchor(e, { reviewId: 'r1', from: 1, to: 6 });
    e.chain().deleteRange({ from: 1, to: 6 }).run();
    const collapsedAt = getReviewAnchorsState(e)?.anchors[0]?.from;

    e.chain()
      .setTextSelection(collapsedAt ?? 1)
      .insertContent('New start. ')
      .run();

    const anchor = getReviewAnchorsState(e)?.anchors[0];
    expect(anchor).toMatchObject({ from: collapsedAt, to: collapsedAt, removed: true });
  });

  it('does not grow when text is typed exactly at the anchor end, after an Auto scan', () => {
    // Regression: an Auto scan's anchor.to lands at the cursor-reachable doc end, exactly
    // where the next keystrokes land - pressing Enter and typing there must not drag the
    // anchor's end (and the comment card with it) down the page with the cursor.
    const e = createEditor('Hello world');
    const end = Selection.atEnd(e.state.doc).to;
    addReviewAnchor(e, { reviewId: 'r1', from: 1, to: end });

    e.chain().setTextSelection(end).insertContent('\nA new paragraph.').run();

    const anchor = getReviewAnchorsState(e)?.anchors[0];
    expect(anchor).toMatchObject({ from: 1, to: end, removed: false });
    expect(e.state.doc.textBetween(anchor?.from ?? 0, anchor?.to ?? 0)).toBe('Hello world');
  });

  it('shifts forward, without growing, when text is typed exactly at the anchor start', () => {
    const e = createEditor('Hello world');
    addReviewAnchor(e, { reviewId: 'r1', from: 1, to: 6 }); // "Hello"

    e.chain().setTextSelection(1).insertContent('Oh, ').run();

    const anchor = getReviewAnchorsState(e)?.anchors[0];
    expect(anchor).toMatchObject({ from: 1 + 4, to: 6 + 4, removed: false });
    expect(e.state.doc.textBetween(anchor?.from ?? 0, anchor?.to ?? 0)).toBe('Hello');
  });

  it('tracks multiple independent anchors through the same edit', () => {
    const e = createEditor('one two three');
    addReviewAnchor(e, { reviewId: 'a', from: 1, to: 4 }); // "one"
    addReviewAnchor(e, { reviewId: 'b', from: 9, to: 14 }); // "three"

    e.chain().setTextSelection(5).insertContent('TWO-AND-A-HALF ').run();

    const anchors = getReviewAnchorsState(e)?.anchors ?? [];
    expect(anchors.find((a) => a.reviewId === 'a')).toMatchObject({ from: 1, to: 4 });
    expect(anchors.find((a) => a.reviewId === 'b')?.from).toBeGreaterThan(9);
  });
});

describe('ReviewAnchorsExtension - seeding on load', () => {
  it('replaces the anchor list with the given saved anchors', () => {
    const e = createEditor('Hello world');
    addReviewAnchor(e, { reviewId: 'stale', from: 1, to: 3 });

    seedReviewAnchors(e, [
      { reviewId: 'r1', from: 1, to: 6 },
      { reviewId: 'r2', from: 7, to: 12 },
    ]);

    const anchors = getReviewAnchorsState(e)?.anchors ?? [];
    expect(anchors.map((a) => a.reviewId)).toEqual(['r1', 'r2']);
  });

  it('seeded anchors remap correctly on the very next edit', () => {
    const e = createEditor('Hello world');
    seedReviewAnchors(e, [{ reviewId: 'r1', from: 7, to: 12 }]); // "world"

    e.chain().setTextSelection(1).insertContent('Say: ').run();

    expect(getReviewAnchorsState(e)?.anchors[0]).toMatchObject({
      from: 7 + 'Say: '.length,
      to: 12 + 'Say: '.length,
    });
  });

  it('clamps a stale anchor past the current doc end instead of leaving it out of range', () => {
    const e = createEditor('Hi'); // doc.content.size is small here
    const docSize = e.state.doc.content.size;

    seedReviewAnchors(e, [{ reviewId: 'r1', from: 1, to: 999 }]);

    const anchor = getReviewAnchorsState(e)?.anchors[0];
    expect(anchor?.to).toBe(docSize);
    expect(() => e.view.coordsAtPos(anchor?.to ?? 0)).not.toThrow();
  });

  it('marks a seeded anchor removed when its saved range has already collapsed', () => {
    const e = createEditor('Hello world');

    seedReviewAnchors(e, [{ reviewId: 'r1', from: 4, to: 4 }]);

    expect(getReviewAnchorsState(e)?.anchors[0]).toMatchObject({ removed: true });
  });
});
