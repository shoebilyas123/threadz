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
 * Assigns each comment a gutter side and vertical offset: sides strictly alternate in
 * document order (left, right, left, ...), aligned with each comment's own anchor height;
 * within a side, a comment that would overlap the one above it is pushed down instead.
 * @param comments Comments to place, in the order their anchors appear in the document.
 * @returns Each comment's side and top offset, in the same order as the input.
 */
export function layoutComments(comments: CommentInput[]): PlacedComment[] {
  let leftNextTop = 0;
  let rightNextTop = 0;

  return comments.map((comment, index) => {
    const side: 'left' | 'right' = index % 2 === 0 ? 'left' : 'right';
    const top = Math.max(comment.anchorY, side === 'left' ? leftNextTop : rightNextTop);
    const nextTop = top + comment.height + GAP;

    if (side === 'left') leftNextTop = nextTop;
    else rightNextTop = nextTop;

    return { id: comment.id, side, top };
  });
}
