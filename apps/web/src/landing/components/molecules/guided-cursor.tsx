import { MousePointer2 } from 'lucide-react';
import { motion } from 'motion/react';

interface GuidedCursorProps {
  x: number;
  y: number;
  visible: boolean;
  clicking: boolean;
}

/** A scripted cursor that glides to a point and shows a click ripple — the mockups' guide. */
export function GuidedCursor({ x, y, visible, clicking }: GuidedCursorProps) {
  return (
    <motion.div
      aria-hidden
      className="pointer-events-none absolute top-0 left-0 z-40"
      initial={false}
      animate={{ x, y, opacity: visible ? 1 : 0 }}
      transition={{ type: 'spring', stiffness: 220, damping: 28 }}
    >
      <MousePointer2 className="size-5 fill-foreground text-background drop-shadow-[0_2px_4px_rgb(0_0_0/0.35)]" />
      {clicking ? (
        <motion.span
          key={`${x}-${y}`}
          className="bg-primary/50 absolute top-0.5 left-0.5 size-3 rounded-full"
          initial={{ scale: 0.4, opacity: 0.8 }}
          animate={{ scale: 2.4, opacity: 0 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
        />
      ) : null}
    </motion.div>
  );
}
