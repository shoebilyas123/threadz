export interface LeaderPathPoint {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
}

/**
 * Builds a smooth SVG connector path between the end of a scanned text block and its comment
 * card's near edge, so the line reads as a curve rather than a straight ruler mark.
 * @param point The start point (anchor end) and end point (card's near edge), in the same
 *   container-relative pixel space used for both card placement and anchor coordinates.
 * @returns An SVG `<path>` `d` attribute.
 */
export function buildLeaderPath({ fromX, fromY, toX, toY }: LeaderPathPoint): string {
  const midX = (fromX + toX) / 2;
  return `M ${fromX} ${fromY} C ${midX} ${fromY} ${midX} ${toY} ${toX} ${toY}`;
}
