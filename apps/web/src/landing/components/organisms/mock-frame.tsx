import type { ReactNode } from 'react';
import { useScaledFrame } from '../../hooks/use-scaled-frame';
import { MockNavbar } from '../molecules/mock-navbar';

interface MockFrameProps {
  children: ReactNode;
  modeLabel?: string;
  wordCount?: number;
  unitsLeft?: number;
}

/**
 * Renders its children inside a fixed 1280px-wide design canvas (so proportions like the 570px
 * note column stay true to the real app) scaled down to fit whatever width its container gives
 * it, topped with a static recreation of the real top bar.
 */
export function MockFrame({ children, modeLabel, wordCount, unitsLeft }: MockFrameProps) {
  const { outerRef, innerRef, scale, scaledHeight, designWidth, cropped } = useScaledFrame();

  return (
    <div
      ref={outerRef}
      aria-hidden
      className={cropped ? 'relative w-full overflow-hidden' : 'relative w-full'}
      style={{ height: scaledHeight || undefined }}
    >
      <div
        ref={innerRef}
        className="border-border bg-background shadow-floating absolute top-0 left-0 origin-top-left overflow-hidden rounded-xl border"
        style={{ width: designWidth, transform: `scale(${scale})` }}
      >
        <MockNavbar modeLabel={modeLabel} wordCount={wordCount} unitsLeft={unitsLeft} />
        {children}
      </div>
    </div>
  );
}
