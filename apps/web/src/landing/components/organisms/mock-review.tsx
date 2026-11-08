import { components as reviewComponents, lib as reviewLib } from '@/reviews';
import { useInView, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { SAMPLE_NOTE_REVIEWED_SENTENCE } from '../../constants/sample-note';
import { SAMPLE_ASK, SAMPLE_FACT_CHECK } from '../../constants/sample-review';
import { useLeaderGeometry } from '../../hooks/use-leader-geometry';
import { GuidedCursor } from '../molecules/guided-cursor';
import { MockNoteEditor } from '../molecules/mock-note-editor';
import { MockScanningBadge } from '../molecules/mock-scanning-badge';

const CARD_CONNECT_OFFSET_PX = 20;
const GUTTER_GAP_PX = 32;
const CARD_WIDTH_PX = 288;
const COLLAPSED_HEIGHT_PX = 100;
const EXPANDED_HEIGHT_PX = 316;
const REVIEWS = [SAMPLE_FACT_CHECK, SAMPLE_ASK];

/**
 * Static recreation of the note editor's signature AI review layer: a squiggle-highlighted
 * sentence, two comment cards floating in the gutters connected by leader lines, and a guided
 * cursor that opens the collapsed one once the section has scrolled into view.
 */
export function MockReview() {
  const { containerRef, sentenceRef, geometry } = useLeaderGeometry();
  const isInView = useInView(containerRef, { once: true, amount: 0.4 });
  const reduceMotion = useReducedMotion();

  const [expanded, setExpanded] = useState(() => new Set([SAMPLE_FACT_CHECK.id]));
  const [cursor, setCursor] = useState({ x: 0, y: 0, visible: false, clicking: false });
  const revealed = isInView || reduceMotion === true;

  const placements = geometry
    ? reviewLib.layoutComments(
        REVIEWS.map((review) => ({
          id: review.id,
          anchorY: geometry.y,
          height: expanded.has(review.id) ? EXPANDED_HEIGHT_PX : COLLAPSED_HEIGHT_PX,
        })),
      )
    : [];
  const placementById = new Map(placements.map((placement) => [placement.id, placement]));

  useEffect(() => {
    if (!isInView || reduceMotion || !geometry) return;
    const placement = placementById.get(SAMPLE_ASK.id);
    if (!placement) return;

    const isRight = placement.side === 'right';
    const cardCenterX = isRight
      ? geometry.containerWidth + GUTTER_GAP_PX + CARD_WIDTH_PX / 2
      : -GUTTER_GAP_PX - CARD_WIDTH_PX / 2;
    const target = { x: cardCenterX, y: placement.top + COLLAPSED_HEIGHT_PX / 2 };

    const timers = [
      setTimeout(() => setCursor({ ...target, visible: true, clicking: false }), 2200),
      setTimeout(() => setCursor((current) => ({ ...current, clicking: true })), 2900),
      setTimeout(() => setExpanded((current) => new Set(current).add(SAMPLE_ASK.id)), 2950),
      setTimeout(() => setCursor((current) => ({ ...current, visible: false })), 3400),
    ];
    return () => {
      for (const timer of timers) clearTimeout(timer);
    };
    // placementById is derived fresh each render from state this effect doesn't depend on reading twice.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isInView, reduceMotion, geometry]);

  const overlay =
    geometry && revealed
      ? (() => {
          const lines = REVIEWS.flatMap((review) => {
            const placement = placementById.get(review.id);
            if (!placement) return [];
            const isRight = placement.side === 'right';
            const cardEdgeX = isRight ? geometry.containerWidth + GUTTER_GAP_PX : -GUTTER_GAP_PX;
            const dotY = placement.top + CARD_CONNECT_OFFSET_PX;
            const path = reviewLib.buildLeaderPath({
              fromX: geometry.x,
              fromY: geometry.y,
              bendX: isRight ? geometry.containerWidth : 0,
              toX: cardEdgeX,
              toY: dotY,
            });
            return [{ id: review.id, path, dotX: cardEdgeX, dotY }];
          });

          return (
            <>
              <MockScanningBadge x={geometry.x} y={geometry.y} />
              <reviewComponents.LeaderLines lines={lines} />
              {REVIEWS.map((review) => {
                const placement = placementById.get(review.id);
                if (!placement) return null;
                return (
                  <div
                    key={review.id}
                    className={
                      placement.side === 'right'
                        ? 'absolute w-72 left-[calc(100%+2rem)]'
                        : 'absolute w-72 right-[calc(100%+2rem)]'
                    }
                    style={{ top: placement.top }}
                  >
                    <reviewComponents.CommentCard
                      review={review}
                      removed={false}
                      expanded={expanded.has(review.id)}
                      onToggleExpand={() =>
                        setExpanded((current) => {
                          const next = new Set(current);
                          if (next.has(review.id)) next.delete(review.id);
                          else next.add(review.id);
                          return next;
                        })
                      }
                      onDelete={() => undefined}
                    />
                  </div>
                );
              })}
            </>
          );
        })()
      : null;

  return (
    <MockNoteEditor
      containerRef={containerRef}
      reviewedSentence={
        <span ref={sentenceRef} className="review-pending-highlight">
          {SAMPLE_NOTE_REVIEWED_SENTENCE}
        </span>
      }
      overlay={
        <>
          {overlay}
          <GuidedCursor
            x={cursor.x}
            y={cursor.y}
            visible={cursor.visible}
            clicking={cursor.clicking}
          />
        </>
      }
    />
  );
}
