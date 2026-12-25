import express, { type Express } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { rateLimit } from 'express-rate-limit';
import type { Pool } from 'pg';
import { env, isProduction } from './config/env';
import { pool as defaultPool } from './db/pool';
import { createUserRepository } from './repositories/userRepository';
import { createNoteRepository } from './repositories/noteRepository';
import { createAuthService } from './services/authService';
import { createNoteService } from './services/noteService';
import { createAuthController } from './controllers/authController';
import { createNoteController } from './controllers/noteController';
import { requireAuth } from './middleware/auth';
import { requestLogger } from './middleware/requestLogger';
import { createErrorHandler, notFoundHandler } from './middleware/errorHandler';
import { authRoutes } from './routes/authRoutes';
import { noteRoutes } from './routes/noteRoutes';
import { AppError } from './utils/AppError';

export interface AppOptions {
  pool?: Pool;
  bcryptRounds?: number;
  authRateLimit?: number;
}

/** Builds the Express app. Tests call this with their own database pool. */
export function createApp(opts: AppOptions = {}): Express {
  const db = opts.pool ?? defaultPool;
  const auth = createAuthService(createUserRepository(db), {
    jwtSecret: env.JWT_SECRET,
    bcryptRounds: opts.bcryptRounds,
  });
  const notes = createNoteService(createNoteRepository(db));
  const authGuard = requireAuth(auth);

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: opts.authRateLimit ?? 20,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (_req, _res, next) =>
      next(new AppError(429, 'TOO_MANY_REQUESTS', 'Too many attempts. Please wait a few minutes and try again')),
  });

  const app = express();
  app.disable('x-powered-by');
  // Only trust X-Forwarded-For behind a known proxy, otherwise clients could fake their IP to dodge the rate limit.
  app.set('trust proxy', env.TRUST_PROXY ? 1 : false);
  app.use(helmet());
  app.use(cors({ origin: env.CLIENT_ORIGIN.split(',').map((o) => o.trim()), credentials: true }));
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  app.use(requestLogger);

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  app.use('/api/auth', authRoutes(createAuthController(auth, { secureCookies: isProduction }), authGuard, authLimiter));
  app.use('/api/notes', noteRoutes(createNoteController(notes), authGuard));

  app.use(notFoundHandler);
  app.use(createErrorHandler({ exposeStack: env.NODE_ENV === 'development' }));
  return app;
}
