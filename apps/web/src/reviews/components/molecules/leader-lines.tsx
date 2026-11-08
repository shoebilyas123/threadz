interface LeaderLine {
  id: string;
  path: string;
  dotX: number;
  dotY: number;
}

interface LeaderLinesProps {
  lines: LeaderLine[];
}

const DOT_DIAMETER = 7.5;

/** SVG overlay drawing each visible comment's connector line from its scanned text to its card. */
export function LeaderLines({ lines }: LeaderLinesProps) {
  if (lines.length === 0) return null;

  return (
    <svg
      className="pointer-events-none absolute inset-0 z-20 size-full overflow-visible"
      aria-hidden="true"
    >
      {lines.map((line) => (
        <g key={line.id}>
          <path d={line.path} fill="none" stroke="var(--color-review-leader)" strokeWidth={1} />
          <circle
            cx={line.dotX}
            cy={line.dotY}
            r={DOT_DIAMETER / 2}
            fill="var(--color-review-leader)"
          />
        </g>
      ))}
    </svg>
  );
}
