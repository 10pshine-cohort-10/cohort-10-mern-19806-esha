import { randomUUID } from 'node:crypto';
import type { UserRecord, UserRepository } from '../../src/repositories/userRepository';
import type { NoteRecord, NoteRepository, NoteSummary, NoteWrite } from '../../src/repositories/noteRepository';

/** In memory stand ins for the repositories, so services can be tested without a database. */
export function fakeUserRepository(): UserRepository & { rows: UserRecord[] } {
  const rows: UserRecord[] = [];
  return {
    rows,
    async findByEmail(email) {
      return rows.find((u) => u.email === email.toLowerCase()) ?? null;
    },
    async findById(id) {
      return rows.find((u) => u.id === id) ?? null;
    },
    async create(input) {
      const user = { id: randomUUID(), createdAt: new Date(), ...input, email: input.email.toLowerCase() };
      rows.push(user);
      return user;
    },
  };
}

export function fakeNoteRepository(): NoteRepository & { rows: NoteRecord[] } {
  const rows: NoteRecord[] = [];
  const mine = (userId: string, id: string) => rows.find((n) => n.userId === userId && n.id === id);
  return {
    rows,
    async listByUser(userId) {
      return rows
        .filter((n) => n.userId === userId)
        .map(({ content: _c, contentText, ...rest }): NoteSummary => ({ ...rest, preview: contentText }));
    },
    async findForUser(userId, id) {
      return mine(userId, id) ?? null;
    },
    async create(userId, data: NoteWrite) {
      const note: NoteRecord = { id: randomUUID(), userId, createdAt: new Date(), updatedAt: new Date(), ...data };
      rows.push(note);
      return note;
    },
    async update(userId, id, data) {
      const note = mine(userId, id);
      if (!note) return null;
      for (const [k, v] of Object.entries(data)) if (v !== undefined) (note as unknown as Record<string, unknown>)[k] = v;
      return note;
    },
    async delete(userId, id) {
      const i = rows.findIndex((n) => n.userId === userId && n.id === id);
      if (i < 0) return false;
      rows.splice(i, 1);
      return true;
    },
  };
}
