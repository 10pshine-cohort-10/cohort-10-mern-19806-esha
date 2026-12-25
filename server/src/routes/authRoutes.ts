import { Router, type RequestHandler } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { validate } from '../middleware/validate';
import { loginSchema, signupSchema } from '../validators/auth';
import type { createAuthController } from '../controllers/authController';

export function authRoutes(
  ctrl: ReturnType<typeof createAuthController>,
  authGuard: RequestHandler,
  limiter: RequestHandler,
): Router {
  const r = Router();
  r.post('/signup', limiter, validate('body', signupSchema), asyncHandler(ctrl.signup));
  r.post('/login', limiter, validate('body', loginSchema), asyncHandler(ctrl.login));
  r.post('/logout', authGuard, asyncHandler(ctrl.logout));
  r.get('/me', authGuard, asyncHandler(ctrl.me));
  return r;
}
