import { NAME_MAX_LENGTH } from '@brainstormer/shared';
import { z } from 'zod';

const nameField = z.string().trim().min(1).max(NAME_MAX_LENGTH);

export const createFolderSchema = z.object({
  name: nameField,
  parentId: z.uuid().nullable().optional(),
});

export const updateFolderSchema = z
  .object({
    name: nameField.optional(),
    parentId: z.uuid().nullable().optional(),
  })
  .refine((value) => value.name !== undefined || value.parentId !== undefined, {
    message: 'Nothing to update',
  });

export type CreateFolderDto = z.infer<typeof createFolderSchema>;
export type UpdateFolderDto = z.infer<typeof updateFolderSchema>;
