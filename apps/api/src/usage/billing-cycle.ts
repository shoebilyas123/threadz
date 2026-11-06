export interface CycleWindow {
  start: Date;
  end: Date;
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
}

function cycleBoundary(anchor: Date, year: number, month: number): Date {
  const day = Math.min(anchor.getUTCDate(), daysInMonth(year, month));
  return new Date(
    Date.UTC(
      year,
      month,
      day,
      anchor.getUTCHours(),
      anchor.getUTCMinutes(),
      anchor.getUTCSeconds(),
      anchor.getUTCMilliseconds(),
    ),
  );
}

/**
 * Computes the monthly cycle containing `now`, anchored to a date's day-of-month (for
 * example a user's signup day). A month shorter than the anchor day clamps to that month's
 * last day, without permanently shifting the anchor in later months.
 * @param anchor The date whose day-of-month anchors the cycle.
 * @param now The moment to find the enclosing cycle for.
 * @returns The cycle's start (inclusive) and end (exclusive).
 */
export function monthlyWindowSince(anchor: Date, now: Date): CycleWindow {
  let year = now.getUTCFullYear();
  let month = now.getUTCMonth();
  let start = cycleBoundary(anchor, year, month);

  if (start > now) {
    month -= 1;
    if (month < 0) {
      month = 11;
      year -= 1;
    }
    start = cycleBoundary(anchor, year, month);
  }

  let endMonth = month + 1;
  let endYear = year;
  if (endMonth > 11) {
    endMonth = 0;
    endYear += 1;
  }

  return { start, end: cycleBoundary(anchor, endYear, endMonth) };
}
