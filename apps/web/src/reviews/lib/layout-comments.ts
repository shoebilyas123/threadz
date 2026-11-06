export interface CommentInput {
  id: string;
  /** Vertical position to align the comment with, in gutter-container pixels. */
  anchorY: number;
  /** Rendered height of the comment card, in pixels. */
  height: number;
}

export interface PlacedComment {
  id: string;
  side: 'left' | 'right';
  top: number;
}

const GAP = 8;

/**
 * Assigns each comment a gutter side and vertical offset: right first, aligned with its
 * text; an overlapping comment moves to the left at the same height; when both sides are
 * already occupied there, it goes on whichever side frees up sooner (right wins ties).
 * @param comments Comments to place, in the order their anchors appear in the document.
 * @returns Each comment's side and top offset, in the same order as the input.
 */
export function layoutComments(comments: CommentInput[]): PlacedComment[] {
  let rightNextTop = 0;
  let leftNextTop = 0;

  return comments.map((comment) => {
    const rightFits = comment.anchorY >= rightNextTop;
    const leftFits = comment.anchorY >= leftNextTop;

    let side: 'left' | 'right';
    if (rightFits) side = 'right';
    else if (leftFits) side = 'left';
    else side = rightNextTop <= leftNextTop ? 'right' : 'left';

    const top = Math.max(comment.anchorY, side === 'right' ? rightNextTop : leftNextTop);
    const nextTop = top + comment.height + GAP;

    if (side === 'right') rightNextTop = nextTop;
    else leftNextTop = nextTop;

    return { id: comment.id, side, top };
  });
}
