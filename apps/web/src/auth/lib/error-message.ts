/**
 * Turns a thrown value into a message that can be shown to a person.
 * @param error The caught value.
 * @param fallback Message to use when nothing better is available.
 * @returns A human-readable message.
 */
export function errorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}
