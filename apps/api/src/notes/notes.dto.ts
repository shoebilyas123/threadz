import { NAME_MAX_LENGTH } from '@brainstormer/shared';
import { z } from 'zod';

const nameField = z.string().trim().min(1).max(NAME_MAX_LENGTH);

export const createNoteSchema = z.object({
  name: nameField,
  folderId: z.uuid(),
});

export const updateNoteSchema = z
  .object({
    name: nameField.optional(),
    folderId: z.uuid().optional(),
  })
  .refine((value) => value.name !== undefined || value.folderId !== undefined, {
    message: 'Nothing to update',
  });

export type CreateNoteDto = z.infer<typeof createNoteSchema>;
export type UpdateNoteDto = z.infer<typeof updateNoteSchema>;
