/**
 * Counts whole days remaining until a date, relative to now.
 * @param date The target date (ISO string or Date).
 * @returns Days remaining, rounded up; 0 or negative once the date has passed.
 */
export function daysUntil(date: string | Date): number {
  const target = typeof date === 'string' ? new Date(date) : date;
  return Math.ceil((target.getTime() - Date.now()) / 86_400_000);
}
