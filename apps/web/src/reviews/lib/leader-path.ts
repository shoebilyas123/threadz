export interface LeaderPathPoint {
  fromX: number;
  fromY: number;
  bendX: number;
  toX: number;
  toY: number;
}

/**
 * Builds an SVG connector path that stays straight while it's still over the article (from the
 * anchor out to the edge of the text column), then curves across the gutter into the card.
 * @param point The anchor's end point, the X where the straight segment ends (the article's
 *   edge on the card's side), and the card's near-edge point - all in the same container-
 *   relative pixel space used for card placement and anchor coordinates.
 * @returns An SVG `<path>` `d` attribute.
 */
export function buildLeaderPath({ fromX, fromY, bendX, toX, toY }: LeaderPathPoint): string {
  const midX = (bendX + toX) / 2;
  return `M ${fromX} ${fromY} L ${bendX} ${fromY} C ${midX} ${fromY} ${midX} ${toY} ${toX} ${toY}`;
}
