import { NAME_MAX_LENGTH } from '@brainstormer/shared';
import { z } from 'zod';

const nameField = z.string().trim().min(1).max(NAME_MAX_LENGTH);
const CONTENT_MAX_LENGTH = 500_000;

export const createNoteSchema = z.object({
  name: nameField,
  folderId: z.uuid().nullable(),
});

export const updateNoteSchema = z
  .object({
    name: nameField.optional(),
    folderId: z.uuid().nullable().optional(),
    content: z.string().max(CONTENT_MAX_LENGTH).optional(),
    version: z.number().int().positive().optional(),
  })
  .refine(
    (value) =>
      value.name !== undefined || value.folderId !== undefined || value.content !== undefined,
    { message: 'Nothing to update' },
  )
  .refine((value) => value.content === undefined || value.version !== undefined, {
    message: 'version is required when updating content',
    path: ['version'],
  });

export type CreateNoteDto = z.infer<typeof createNoteSchema>;
export type UpdateNoteDto = z.infer<typeof updateNoteSchema>;
