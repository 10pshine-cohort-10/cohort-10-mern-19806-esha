import type { ErrorRequestHandler, RequestHandler } from 'express';
import { AppError } from '../utils/AppError';
import { logger } from '../utils/logger';

export const notFoundHandler: RequestHandler = (req, _res, next) => {
  next(AppError.notFound(`No route for ${req.method} ${req.path}`));
};

/**
 * A safe summary of an error for the logs. Database errors can carry parts of the
 * submitted data (where, detail), so only fixed fields are kept.
 */
export function safeErrorForLog(err: unknown): Record<string, unknown> {
  if (!(err instanceof Error)) return { type: typeof err };
  const e = err as Error & { code?: unknown; severity?: unknown; constraint?: unknown; table?: unknown; column?: unknown };
  const isDatabaseError = typeof e.code === 'string' && typeof e.severity === 'string';
  if (isDatabaseError) {
    return { type: 'DatabaseError', code: e.code, constraint: e.constraint, table: e.table, column: e.column };
  }
  return { type: e.name, message: e.message, stack: e.stack };
}

interface BodyParserError extends Error {
  type?: string;
  status?: number;
}

/**
 * The one place errors end up. Known errors (AppError) keep their message,
 * anything unexpected becomes a generic 500 and the details go to the logs only.
 */
export function createErrorHandler(opts: { exposeStack: boolean }): ErrorRequestHandler {
  return (err: unknown, req, res, _next) => {
    let appError: AppError;
    const bpErr = err as BodyParserError;
    if (err instanceof AppError) {
      appError = err;
    } else if (bpErr?.type === 'entity.parse.failed') {
      appError = new AppError(400, 'BAD_REQUEST', 'The request body is not valid JSON');
    } else if (bpErr?.type === 'entity.too.large') {
      appError = new AppError(413, 'BAD_REQUEST', 'The request is too large');
    } else {
      appError = new AppError(500, 'INTERNAL_ERROR', 'Something went wrong on our side. Please try again');
    }

    const log = (req as unknown as { log?: typeof logger }).log ?? logger;
    const context = { code: appError.code, status: appError.status, userId: req.user?.id };
    if (appError.status >= 500) log.error({ ...context, error: safeErrorForLog(err) }, 'Unhandled error');
    else log.warn(context, appError.message);

    res.status(appError.status).json({
      error: {
        code: appError.code,
        message: appError.message,
        ...(appError.details ? { details: appError.details } : {}),
        ...(opts.exposeStack && appError.status >= 500 && err instanceof Error ? { stack: err.stack } : {}),
      },
    });
  };
}
