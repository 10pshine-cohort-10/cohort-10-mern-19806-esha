import { expect } from 'chai';
import { createNoteRepository } from '../../src/repositories/noteRepository';
import { createUserRepository } from '../../src/repositories/userRepository';
import { pool, resetDatabase } from '../helpers/db';

const base = { content: { type: 'doc', content: [] }, contentText: '', paperStyle: 'lined' as const, shelf: null, isFavorite: false };

describe('noteRepository (PostgreSQL)', () => {
  const notes = createNoteRepository(pool);
  const users = createUserRepository(pool);
  let userId: string;

  beforeEach(async () => {
    await resetDatabase();
    userId = (await users.create({ name: 'U', email: 'U@Repo.test', passwordHash: 'x' })).id;
  });

  it('stores emails in lower case and finds them in any case', async () => {
    expect((await users.findByEmail('u@REPO.test'))?.id).to.equal(userId);
  });

  it('treats % and _ in a search as plain text', async () => {
    await notes.create(userId, { ...base, title: '50% done' });
    await notes.create(userId, { ...base, title: '500 words' });
    const hits = await notes.listByUser(userId, { search: '50%' });
    expect(hits.map((n) => n.title)).to.deep.equal(['50% done']);
  });

  it('updates only the given columns and bumps updated_at', async () => {
    const note = await notes.create(userId, { ...base, title: 'Keep me' });
    const updated = await notes.update(userId, note.id, { isFavorite: true });
    expect(updated).to.include({ title: 'Keep me', isFavorite: true });
    expect(updated!.updatedAt.getTime()).to.be.at.least(note.updatedAt.getTime());
  });

  it('returns the note unchanged when nothing is sent', async () => {
    const note = await notes.create(userId, { ...base, title: 'Same' });
    expect((await notes.update(userId, note.id, {}))?.title).to.equal('Same');
  });

  it('deletes notes when their user is deleted', async () => {
    await notes.create(userId, { ...base, title: 'Gone soon' });
    await pool.query('DELETE FROM users WHERE id = $1', [userId]);
    expect((await pool.query('SELECT count(*)::int AS n FROM notes')).rows[0].n).to.equal(0);
  });
});
