import { describe, expect, it } from 'vitest';
import { updateNoteSchema } from './notes.dto.js';

describe('updateNoteSchema', () => {
  it('rejects an empty update', () => {
    expect(updateNoteSchema.safeParse({}).success).toBe(false);
  });

  it('accepts a name-only rename with no version', () => {
    expect(updateNoteSchema.safeParse({ name: 'New name' }).success).toBe(true);
  });

  it('rejects content without a version', () => {
    const result = updateNoteSchema.safeParse({ content: 'hello' });
    expect(result.success).toBe(false);
  });

  it('accepts content with a version', () => {
    expect(updateNoteSchema.safeParse({ content: 'hello', version: 1 }).success).toBe(true);
  });
});
