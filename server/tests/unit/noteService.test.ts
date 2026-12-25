import { expect } from 'chai';
import { createNoteService } from '../../src/services/noteService';
import { AppError } from '../../src/utils/AppError';
import { fakeNoteRepository } from '../helpers/fakes';

const doc = (text: string) => ({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] });

describe('noteService', () => {
  it('creates a note with sensible defaults and a plain text copy', async () => {
    const repo = fakeNoteRepository();
    const notes = createNoteService(repo);
    const note = await notes.create('u1', { content: doc('hello world'), shelf: '  ' });
    expect(note).to.include({ title: 'Untitled', paperStyle: 'lined', isFavorite: false, shelf: null, contentText: 'hello world' });
  });

  it('updates only the fields that were sent and refreshes the plain text', async () => {
    const notes = createNoteService(fakeNoteRepository());
    const note = await notes.create('u1', { title: 'Old', content: doc('first') });
    const updated = await notes.update('u1', note.id, { content: doc('second'), isFavorite: true });
    expect(updated).to.include({ title: 'Old', isFavorite: true, contentText: 'second' });
  });

  it('treats another user\'s note as not found for get, update and delete', async () => {
    const notes = createNoteService(fakeNoteRepository());
    const note = await notes.create('owner', { title: 'Private' });
    for (const attempt of [
      () => notes.get('intruder', note.id),
      () => notes.update('intruder', note.id, { title: 'Hacked' }),
      () => notes.remove('intruder', note.id),
    ]) {
      try {
        await attempt();
        expect.fail('should not reach here');
      } catch (err) {
        expect(err).to.be.instanceOf(AppError);
        expect((err as AppError).status).to.equal(404);
      }
    }
    expect((await notes.get('owner', note.id)).title).to.equal('Private');
  });

  it('refuses a save based on an old version with CONFLICT', async () => {
    const notes = createNoteService(fakeNoteRepository());
    const note = await notes.create('u1', { title: 'v1' });
    await notes.update('u1', note.id, { title: 'from tab A', expectedVersion: 1 });
    try {
      await notes.update('u1', note.id, { title: 'from tab B', expectedVersion: 1 });
      expect.fail('should conflict');
    } catch (err) {
      expect((err as AppError).code).to.equal('CONFLICT');
    }
    expect((await notes.get('u1', note.id)).title).to.equal('from tab A');
  });

  it('still answers 404, not CONFLICT, for someone else\'s note', async () => {
    const notes = createNoteService(fakeNoteRepository());
    const note = await notes.create('owner', {});
    try {
      await notes.update('intruder', note.id, { title: 'x', expectedVersion: 1 });
      expect.fail('should fail');
    } catch (err) {
      expect((err as AppError).status).to.equal(404);
    }
  });

  it('removes a note for its owner', async () => {
    const repo = fakeNoteRepository();
    const notes = createNoteService(repo);
    const note = await notes.create('u1', {});
    await notes.remove('u1', note.id);
    expect(repo.rows).to.have.length(0);
  });
});
