import type { CookieOptions, Request, Response } from 'express';
import type { AuthService } from '../services/authService';
import { AUTH_COOKIE } from '../middleware/auth';
import { logger } from '../utils/logger';

export function createAuthController(auth: AuthService, opts: { secureCookies: boolean }) {
  const cookieOptions: CookieOptions = {
    httpOnly: true,
    sameSite: 'lax',
    secure: opts.secureCookies,
    path: '/',
  };

  const setSession = (res: Response, token: string) =>
    res.cookie(AUTH_COOKIE, token, { ...cookieOptions, maxAge: auth.tokenTtlSeconds * 1000 });

  return {
    async signup(req: Request, res: Response) {
      const { user, token } = await auth.signup(req.body);
      setSession(res, token);
      logger.info({ event: 'user.signed_up', userId: user.id }, 'User signed up');
      res.status(201).json({ user });
    },

    async login(req: Request, res: Response) {
      const { user, token } = await auth.login(req.body);
      setSession(res, token);
      logger.info({ event: 'user.logged_in', userId: user.id }, 'User logged in');
      res.json({ user });
    },

    async logout(req: Request, res: Response) {
      res.clearCookie(AUTH_COOKIE, cookieOptions);
      logger.info({ event: 'user.logged_out', userId: req.user?.id }, 'User logged out');
      res.status(204).end();
    },

    async me(req: Request, res: Response) {
      const user = await auth.getUser(req.user!.id);
      res.json({ user });
    },
  };
}
