import { Router, type RequestHandler } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { validate } from '../middleware/validate';
import { createNoteSchema, listNotesQuery, noteIdParams, updateNoteSchema } from '../validators/notes';
import type { createNoteController } from '../controllers/noteController';

export function noteRoutes(ctrl: ReturnType<typeof createNoteController>, authGuard: RequestHandler): Router {
  const r = Router();
  r.use(authGuard);
  r.get('/', validate('query', listNotesQuery), asyncHandler(ctrl.list));
  r.post('/', validate('body', createNoteSchema), asyncHandler(ctrl.create));
  r.get('/:id', validate('params', noteIdParams), asyncHandler(ctrl.get));
  r.put('/:id', validate('params', noteIdParams), validate('body', updateNoteSchema), asyncHandler(ctrl.update));
  r.delete('/:id', validate('params', noteIdParams), asyncHandler(ctrl.remove));
  return r;
}
