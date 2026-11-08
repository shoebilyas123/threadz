interface MockScanningBadgeProps {
  x: number;
  y: number;
}

/** Static recreation of the floating "Review..." badge shown while a scan is in flight. */
export function MockScanningBadge({ x, y }: MockScanningBadgeProps) {
  return (
    <div
      aria-hidden
      className="bg-card border-border text-muted-foreground shadow-popover pointer-events-none absolute z-30 flex items-center gap-2 rounded-full border px-2.5 py-1 text-xs"
      style={{ left: x + 4, top: y - 28 }}
    >
      <span className="review-box-bounce bg-primary block size-2.5 rounded-sm" />
      <span>Review...</span>
    </div>
  );
}
