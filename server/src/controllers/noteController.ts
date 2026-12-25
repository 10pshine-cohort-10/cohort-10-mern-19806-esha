import type { Request, Response } from 'express';
import type { NoteService } from '../services/noteService';
import type { NoteFilters } from '../repositories/noteRepository';
import { logger } from '../utils/logger';

/** Controllers only read the request, call the service and send the answer. */
export function createNoteController(notes: NoteService) {
  return {
    async list(req: Request, res: Response) {
      const filters = (res.locals.query ?? {}) as NoteFilters;
      const items = await notes.list(req.user!.id, filters);
      res.json({ notes: items });
    },

    async get(req: Request, res: Response) {
      const note = await notes.get(req.user!.id, req.params.id);
      res.json({ note });
    },

    async create(req: Request, res: Response) {
      const note = await notes.create(req.user!.id, req.body);
      logger.info({ event: 'note.created', userId: req.user!.id, noteId: note.id }, 'Note created');
      res.status(201).json({ note });
    },

    async update(req: Request, res: Response) {
      const note = await notes.update(req.user!.id, req.params.id, req.body);
      logger.info({ event: 'note.updated', userId: req.user!.id, noteId: note.id }, 'Note updated');
      res.json({ note });
    },

    async remove(req: Request, res: Response) {
      await notes.remove(req.user!.id, req.params.id);
      logger.info({ event: 'note.deleted', userId: req.user!.id, noteId: req.params.id }, 'Note deleted');
      res.status(204).end();
    },
  };
}
