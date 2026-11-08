import { useEffect, useRef, useState } from 'react';

const DESIGN_WIDTH = 1280;
const PHONE_MEDIA_QUERY = '(max-width: 640px)';
// Below this, scaling to fit the full 1280px canvas makes text illegible, so phones get a
// cropped, zoomed-in view of the mockup's top (where its signature content lives) instead.
const PHONE_MIN_SCALE = 0.62;
const PHONE_CROP_HEIGHT_PX = 420;

/**
 * Measures a container's width and its natural (unscaled) content height, returning a scale
 * factor that fits a DESIGN_WIDTH-px-wide mockup inside the container at any viewport size. On
 * a phone-width viewport, the scale is floored and the visible area capped, cropping to a
 * zoomed-in view of the mockup's top rather than shrinking it to illegible size.
 * @returns Refs for the outer (measured) and inner (content) elements, the current scale, the
 *   height the outer element should reserve, and whether it's showing a cropped phone view.
 */
export function useScaledFrame() {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [fitScale, setFitScale] = useState(1);
  const [naturalHeight, setNaturalHeight] = useState(0);
  const [isPhone, setIsPhone] = useState(false);

  useEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;

    const outerObserver = new ResizeObserver(([entry]) => {
      if (entry) setFitScale(entry.contentRect.width / DESIGN_WIDTH);
    });
    const innerObserver = new ResizeObserver(([entry]) => {
      if (entry) setNaturalHeight(entry.contentRect.height);
    });
    outerObserver.observe(outer);
    innerObserver.observe(inner);

    const media = window.matchMedia(PHONE_MEDIA_QUERY);
    const onChange = (): void => setIsPhone(media.matches);
    onChange();
    media.addEventListener('change', onChange);

    return () => {
      outerObserver.disconnect();
      innerObserver.disconnect();
      media.removeEventListener('change', onChange);
    };
  }, []);

  const scale = isPhone ? Math.max(fitScale, PHONE_MIN_SCALE) : fitScale;
  const scaledHeight = naturalHeight * scale;

  return {
    outerRef,
    innerRef,
    scale,
    scaledHeight: isPhone ? Math.min(scaledHeight, PHONE_CROP_HEIGHT_PX) : scaledHeight,
    designWidth: DESIGN_WIDTH,
    cropped: isPhone,
  };
}
