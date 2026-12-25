import { request } from './http';
import type { User } from './types';

export const authApi = {
  me: () => request<{ user: User }>('GET', '/auth/me').then((r) => r.user),
  login: (email: string, password: string) =>
    request<{ user: User }>('POST', '/auth/login', { email, password }).then((r) => r.user),
  signup: (name: string, email: string, password: string) =>
    request<{ user: User }>('POST', '/auth/signup', { name, email, password }).then((r) => r.user),
  logout: () => request<void>('POST', '/auth/logout'),
};
