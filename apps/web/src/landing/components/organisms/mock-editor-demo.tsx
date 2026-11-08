import { useReducedMotion } from 'motion/react';
import { useLayoutEffect, useRef, useState } from 'react';
import { SAMPLE_NOTE_REVIEWED_SENTENCE } from '../../constants/sample-note';
import { usePlayInView } from '../../hooks/use-play-in-view';
import { GuidedCursor } from '../molecules/guided-cursor';
import { MockNoteEditor } from '../molecules/mock-note-editor';
import { MockSelectionMenu } from '../molecules/mock-selection-menu';

interface SelectionRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

const DRAG_DURATION_MS = 900;
const MENU_DELAY_MS = 300;
const CLICK_DELAY_MS = 900;
const MENU_BUTTON_OFFSET = { x: 45, y: 16 };

/**
 * Composes the plain note editor mockup with a scripted "select the sentence, then review it"
 * performance: a guided cursor drags across the text, a selection highlight grows under it,
 * the Manual-mode review menu appears, and the cursor clicks "Review now".
 */
export function MockEditorDemo() {
  const { ref: sectionRef, isInView } = usePlayInView();
  const sentenceRef = useRef<HTMLSpanElement>(null);
  const reduceMotion = useReducedMotion();

  const [rects, setRects] = useState<SelectionRect[]>([]);
  const [grown, setGrown] = useState(false);
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const [cursor, setCursor] = useState({ x: 0, y: 0, visible: false, clicking: false });

  useLayoutEffect(() => {
    if (!isInView || reduceMotion) return;

    const container = sectionRef.current;
    const sentence = sentenceRef.current;
    if (!container || !sentence) return;

    const range = document.createRange();
    range.selectNodeContents(sentence);
    const clientRects = Array.from(range.getClientRects());
    const firstRect = clientRects[0];
    const lastRect = clientRects[clientRects.length - 1];
    if (!firstRect || !lastRect) return;

    const containerRect = container.getBoundingClientRect();
    const toLocal = (rect: DOMRect): SelectionRect => ({
      left: rect.left - containerRect.left,
      top: rect.top - containerRect.top,
      width: rect.width,
      height: rect.height,
    });

    const start = { x: firstRect.left - containerRect.left, y: firstRect.top - containerRect.top };
    const end = { x: lastRect.right - containerRect.left, y: lastRect.bottom - containerRect.top };
    const menuOrigin = { x: end.x, y: end.y + 8 };

    const timers = [
      setTimeout(() => setCursor({ ...start, visible: true, clicking: false }), 100),
      setTimeout(() => setCursor({ ...start, visible: true, clicking: true }), 500),
      setTimeout(() => {
        // Mounted at width 0 first, so the width set a frame later has something to transition
        // from - setting both in the same commit would just paint the final width immediately.
        setRects(clientRects.map(toLocal));
        setCursor({ ...end, visible: true, clicking: true });
      }, 600),
      setTimeout(() => setGrown(true), 620),
      setTimeout(() => {
        setCursor((current) => ({ ...current, clicking: false }));
      }, 600 + DRAG_DURATION_MS),
      setTimeout(() => setMenu(menuOrigin), 600 + DRAG_DURATION_MS + MENU_DELAY_MS),
      setTimeout(
        () =>
          setCursor({
            x: menuOrigin.x + MENU_BUTTON_OFFSET.x,
            y: menuOrigin.y + MENU_BUTTON_OFFSET.y,
            visible: true,
            clicking: false,
          }),
        600 + DRAG_DURATION_MS + MENU_DELAY_MS + 300,
      ),
      setTimeout(
        () => setCursor((current) => ({ ...current, clicking: true })),
        600 + DRAG_DURATION_MS + MENU_DELAY_MS + CLICK_DELAY_MS,
      ),
    ];

    return () => {
      for (const timer of timers) clearTimeout(timer);
    };
  }, [isInView, reduceMotion, sectionRef]);

  return (
    <div ref={sectionRef} className="relative">
      <MockNoteEditor
        reviewedSentence={<span ref={sentenceRef}>{SAMPLE_NOTE_REVIEWED_SENTENCE}</span>}
      />
      {rects.map((rect) => (
        <div
          key={`${rect.left}-${rect.top}`}
          aria-hidden
          className="pointer-events-none absolute"
          style={{
            left: rect.left,
            top: rect.top,
            width: grown ? rect.width : 0,
            height: rect.height,
            background: 'var(--review-selection)',
            transition: `width ${DRAG_DURATION_MS}ms ease-out`,
          }}
        />
      ))}
      {menu ? <MockSelectionMenu x={menu.x} y={menu.y} reviewing={cursor.clicking} /> : null}
      <GuidedCursor x={cursor.x} y={cursor.y} visible={cursor.visible} clicking={cursor.clicking} />
    </div>
  );
}
