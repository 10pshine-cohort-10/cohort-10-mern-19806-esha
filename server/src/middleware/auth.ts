import type { RequestHandler } from 'express';
import type { AuthService } from '../services/authService';
import { AppError } from '../utils/AppError';

export const AUTH_COOKIE = 'margin_token';

/** Lets the request through only with a valid login cookie, and records who the user is. */
export function requireAuth(auth: AuthService): RequestHandler {
  return (req, _res, next) => {
    const token: unknown = req.cookies?.[AUTH_COOKIE];
    if (typeof token !== 'string' || token.length === 0) return next(AppError.unauthorized());
    try {
      const payload = auth.verifyToken(token);
      req.user = { id: payload.sub, email: payload.email };
      next();
    } catch (err) {
      next(err);
    }
  };
}
