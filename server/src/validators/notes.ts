import { z } from 'zod';

const MAX_DOC_BYTES = 500_000;

const MAX_DEPTH = 30;

interface Node {
  type: string;
  text?: string;
  content?: Node[];
}

/**
 * One TipTap node. We check the fields our code reads (type, text, content), all the way down,
 * and let TipTap keep its own extra fields such as attrs and marks.
 */
const nodeSchema: z.ZodType<Node> = z.lazy(() =>
  z
    .object({
      type: z.string().min(1).max(50),
      text: z.string().optional(),
      content: z.array(nodeSchema).optional(),
    })
    .passthrough(),
);

const depthOf = (n: Node): number => 1 + Math.max(0, ...(n.content ?? []).map(depthOf));

const docSchema = z
  .object({ type: z.literal('doc'), content: z.array(nodeSchema).default([]) })
  .passthrough()
  .refine((doc) => JSON.stringify(doc).length <= MAX_DOC_BYTES, 'Note is too large')
  .refine((doc) => depthOf(doc as Node) <= MAX_DEPTH, 'Note is nested too deeply');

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
  .object({ ...fields, expectedVersion: z.number().int().positive() })
  .partial()
  .strict()
  .refine((v) => Object.keys(v).some((k) => k !== 'expectedVersion'), 'Send at least one field to update');

export const noteIdParams = z.object({ id: z.string().uuid('Note not found') });

export const listNotesQuery = z
  .object({
    search: z.string().trim().max(100).optional(),
    favorite: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
    shelf: z.string().trim().max(40).optional(),
  })
  .strict();
