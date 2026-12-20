import type { RequestHandler } from 'express';
import type { ZodType } from 'zod';
import { AppError } from '../utils/AppError';

type Part = 'body' | 'query' | 'params';

/**
 * Checks one part of the request against a zod schema.
 * The clean, typed value replaces req.body / req.params; a parsed query goes to res.locals.query.
 */
export function validate(part: Part, schema: ZodType): RequestHandler {
  return (req, res, next) => {
    const result = schema.safeParse(req[part] ?? {});
    if (!result.success) {
      // A malformed note id is treated like a missing note, so we never hint at what exists.
      if (part === 'params') return next(AppError.notFound('Note not found'));
      const fields = result.error.issues.map((i) => ({ field: i.path.join('.') || part, message: i.message }));
      return next(new AppError(400, 'VALIDATION_ERROR', fields[0]?.message ?? 'Invalid request', fields));
    }
    if (part === 'query') res.locals.query = result.data;
    else req[part] = result.data;
    next();
  };
}
