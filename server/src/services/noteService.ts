import { AppError } from '../utils/AppError';
import { extractText, type DocNode } from '../utils/extractText';
import type { NoteFilters, NoteRepository, NoteWrite, PaperStyle } from '../repositories/noteRepository';

export interface NoteInput {
  title?: string;
  content?: DocNode;
  paperStyle?: PaperStyle;
  shelf?: string | null;
  isFavorite?: boolean;
  expectedVersion?: number;
}

const EMPTY_DOC: DocNode = { type: 'doc', content: [] };

const cleanShelf = (shelf: string | null | undefined) => {
  if (shelf === undefined) return undefined;
  const trimmed = shelf?.trim();
  return trimmed ? trimmed : null;
};

export function createNoteService(notes: NoteRepository) {
  const notFound = () => AppError.notFound('Note not found');

  return {
    list(userId: string, filters: NoteFilters) {
      return notes.listByUser(userId, filters);
    },

    async get(userId: string, id: string) {
      const note = await notes.findForUser(userId, id);
      if (!note) throw notFound();
      return note;
    },

    create(userId: string, input: NoteInput) {
      const content = input.content ?? EMPTY_DOC;
      const data: NoteWrite = {
        title: input.title?.trim() || 'Untitled',
        content,
        contentText: extractText(content),
        paperStyle: input.paperStyle ?? 'lined',
        shelf: cleanShelf(input.shelf) ?? null,
        isFavorite: input.isFavorite ?? false,
      };
      return notes.create(userId, data);
    },

    async update(userId: string, id: string, input: NoteInput) {
      const data: Partial<NoteWrite> = {
        title: input.title === undefined ? undefined : input.title.trim() || 'Untitled',
        paperStyle: input.paperStyle,
        shelf: cleanShelf(input.shelf),
        isFavorite: input.isFavorite,
      };
      if (input.content !== undefined) {
        data.content = input.content;
        data.contentText = extractText(input.content);
      }
      const note = await notes.update(userId, id, data, input.expectedVersion);
      if (note) return note;
      // Nothing changed: either the note is not this user's, or it was saved somewhere else first.
      if (input.expectedVersion !== undefined && (await notes.findForUser(userId, id))) {
        throw new AppError(409, 'CONFLICT', 'This note was changed somewhere else, for example in another tab. Reload it to see the latest version');
      }
      throw notFound();
    },

    async remove(userId: string, id: string) {
      const deleted = await notes.delete(userId, id);
      if (!deleted) throw notFound();
    },
  };
}

export type NoteService = ReturnType<typeof createNoteService>;
