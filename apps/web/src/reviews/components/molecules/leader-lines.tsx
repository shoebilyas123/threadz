interface LeaderLine {
  id: string;
  path: string;
}

interface LeaderLinesProps {
  lines: LeaderLine[];
}

/** SVG overlay drawing each visible comment's connector line from its scanned text to its card. */
export function LeaderLines({ lines }: LeaderLinesProps) {
  if (lines.length === 0) return null;

  return (
    <svg
      className="pointer-events-none absolute inset-0 size-full overflow-visible"
      aria-hidden="true"
    >
      {lines.map((line) => (
        <path
          key={line.id}
          d={line.path}
          fill="none"
          stroke="var(--color-review-leader)"
          strokeWidth={1.5}
        />
      ))}
    </svg>
  );
}
