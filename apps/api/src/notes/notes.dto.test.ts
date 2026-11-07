import { describe, expect, it } from 'vitest';
import { createNoteSchema, updateNoteSchema } from './notes.dto.js';

describe('createNoteSchema', () => {
  it('accepts a null folderId for a root-level note', () => {
    expect(createNoteSchema.safeParse({ name: 'Idea', folderId: null }).success).toBe(true);
  });

  it('accepts a uuid folderId', () => {
    expect(
      createNoteSchema.safeParse({
        name: 'Idea',
        folderId: '01a1ae03-e689-74cd-88e9-204babd76141',
      }).success,
    ).toBe(true);
  });

  it('rejects a missing folderId', () => {
    expect(createNoteSchema.safeParse({ name: 'Idea' }).success).toBe(false);
  });
});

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

  it('accepts a null folderId to move a note to the root', () => {
    expect(updateNoteSchema.safeParse({ folderId: null }).success).toBe(true);
  });
});
