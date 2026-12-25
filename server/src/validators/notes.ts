import { z } from 'zod';

const MAX_DOC_BYTES = 500_000;

/** A TipTap document: we only check its outer shape and size, TipTap owns the rest. */
const docSchema = z
  .object({ type: z.literal('doc'), content: z.array(z.record(z.string(), z.unknown())).default([]) })
  .passthrough()
  .refine((doc) => JSON.stringify(doc).length <= MAX_DOC_BYTES, 'Note is too large');

export const paperStyleSchema = z.enum(['lined', 'dotted', 'grid', 'blank']);

const fields = {
  title: z.string().max(200, 'Title is too long'),
  content: docSchema,
  paperStyle: paperStyleSchema,
  shelf: z.string().max(40, 'Shelf name is too long').nullable(),
  isFavorite: z.boolean(),
};

export const createNoteSchema = z.object(fields).partial().strict();

export const updateNoteSchema = z
  .object(fields)
  .partial()
  .strict()
  .refine((v) => Object.keys(v).length > 0, 'Send at least one field to update');

export const noteIdParams = z.object({ id: z.string().uuid('Note not found') });

export const listNotesQuery = z
  .object({
    search: z.string().trim().max(100).optional(),
    favorite: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
    shelf: z.string().trim().max(40).optional(),
  })
  .strict();
