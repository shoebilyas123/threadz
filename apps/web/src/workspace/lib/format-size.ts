const UNITS = ['B', 'KB', 'MB', 'GB'] as const;

/**
 * Formats a byte count as a short human-readable size, e.g. `1536` -> `"1.5 KB"`.
 * @param bytes The size in bytes.
 * @returns The formatted size.
 */
export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;

  let value = bytes;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < UNITS.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }
  return `${value.toFixed(1)} ${UNITS[unitIndex]}`;
}
