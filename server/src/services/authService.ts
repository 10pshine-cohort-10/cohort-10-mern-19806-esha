import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { AppError } from '../utils/AppError';
import type { UserRecord, UserRepository } from '../repositories/userRepository';

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  createdAt: Date;
}

export interface AuthServiceOptions {
  jwtSecret: string;
  tokenTtlSeconds?: number;
  bcryptRounds?: number;
}

export interface TokenPayload {
  sub: string;
  email: string;
}

export const toPublicUser = ({ id, name, email, createdAt }: UserRecord): PublicUser => ({ id, name, email, createdAt });

export function createAuthService(users: UserRepository, opts: AuthServiceOptions) {
  const ttl = opts.tokenTtlSeconds ?? 60 * 60 * 24;
  const rounds = opts.bcryptRounds ?? 12;

  const issueToken = (user: UserRecord): string =>
    jwt.sign({ sub: user.id, email: user.email } satisfies TokenPayload, opts.jwtSecret, { expiresIn: ttl });

  return {
    tokenTtlSeconds: ttl,

    async signup(input: { name: string; email: string; password: string }) {
      const existing = await users.findByEmail(input.email);
      if (existing) throw new AppError(409, 'EMAIL_TAKEN', 'An account with this email already exists');
      const passwordHash = await bcrypt.hash(input.password, rounds);
      let user: UserRecord;
      try {
        user = await users.create({ name: input.name.trim(), email: input.email, passwordHash });
      } catch (err) {
        // Two sign ups with the same email at the same moment: the database's unique index catches the second one.
        if ((err as { code?: string }).code === '23505') {
          throw new AppError(409, 'EMAIL_TAKEN', 'An account with this email already exists');
        }
        throw err;
      }
      return { user: toPublicUser(user), token: issueToken(user) };
    },

    async login(input: { email: string; password: string }) {
      const user = await users.findByEmail(input.email);
      // Same message whether the email or the password is wrong, so nobody can test which emails exist.
      const ok = user ? await bcrypt.compare(input.password, user.passwordHash) : false;
      if (!user || !ok) throw new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect');
      return { user: toPublicUser(user), token: issueToken(user) };
    },

    verifyToken(token: string): TokenPayload {
      try {
        const decoded = jwt.verify(token, opts.jwtSecret);
        if (typeof decoded === 'string' || typeof decoded.sub !== 'string') throw new Error('bad payload');
        return { sub: decoded.sub, email: String(decoded.email) };
      } catch {
        throw AppError.unauthorized('Your session has ended. Please log in again');
      }
    },

    async getUser(id: string): Promise<PublicUser> {
      const user = await users.findById(id);
      if (!user) throw AppError.unauthorized();
      return toPublicUser(user);
    },
  };
}

export type AuthService = ReturnType<typeof createAuthService>;
