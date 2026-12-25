import { expect } from 'chai';
import request from 'supertest';
import { createApp } from '../../src/app';
import { pool, resetDatabase } from '../helpers/db';

const app = createApp({ bcryptRounds: 4, authRateLimit: 1000 });
const doc = (text: string) => ({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] });

async function loggedIn(email: string) {
  const agent = request.agent(app);
  await agent.post('/api/auth/signup').send({ name: email.split('@')[0], email, password: 'notes2026' });
  return agent;
}

describe('notes routes', () => {
  beforeEach(resetDatabase);

  it('needs a login for every notes route', async () => {
    expect((await request(app).get('/api/notes')).status).to.equal(401);
    expect((await request(app).post('/api/notes').send({})).status).to.equal(401);
  });

  it('creates, reads, updates and deletes a note', async () => {
    const a = await loggedIn('a@margin.app');
    const created = await a.post('/api/notes').send({ title: 'Groceries', content: doc('eggs and milk'), paperStyle: 'dotted' });
    expect(created.status).to.equal(201);
    const id = created.body.note.id;
    expect(created.body.note).to.include({ title: 'Groceries', paperStyle: 'dotted', contentText: 'eggs and milk' });

    const read = await a.get(`/api/notes/${id}`);
    expect(read.status).to.equal(200);
    expect(read.body.note.content).to.deep.equal(doc('eggs and milk'));

    const updated = await a.put(`/api/notes/${id}`).send({ title: 'Weekly groceries', isFavorite: true });
    expect(updated.status).to.equal(200);
    expect(updated.body.note).to.include({ title: 'Weekly groceries', isFavorite: true });

    expect((await a.delete(`/api/notes/${id}`)).status).to.equal(204);
    expect((await a.get(`/api/notes/${id}`)).status).to.equal(404);
  });

  it('never lets one user see, change or delete another user\'s note', async () => {
    const a = await loggedIn('a@margin.app');
    const b = await loggedIn('b@margin.app');
    const { body } = await a.post('/api/notes').send({ title: 'A secret', content: doc('private') });
    const id = body.note.id;

    expect((await b.get(`/api/notes/${id}`)).status).to.equal(404);
    expect((await b.put(`/api/notes/${id}`).send({ title: 'Hacked' })).status).to.equal(404);
    expect((await b.delete(`/api/notes/${id}`)).status).to.equal(404);
    expect((await b.get('/api/notes')).body.notes).to.have.length(0);

    const stillThere = await a.get(`/api/notes/${id}`);
    expect(stillThere.body.note.title).to.equal('A secret');
  });

  it('lists only my notes, with search, favourite and shelf filters', async () => {
    const a = await loggedIn('a@margin.app');
    await a.post('/api/notes').send({ title: 'Trip to Porto', shelf: 'Travel', isFavorite: true });
    await a.post('/api/notes').send({ title: 'Groceries', content: doc('100% fresh milk'), shelf: 'Home' });
    await a.post('/api/notes').send({ title: 'Journal' });

    const all = await a.get('/api/notes');
    expect(all.body.notes).to.have.length(3);
    expect(all.body.notes[0]).to.not.have.property('content');

    expect((await a.get('/api/notes?search=milk')).body.notes.map((n: { title: string }) => n.title)).to.deep.equal(['Groceries']);
    expect((await a.get('/api/notes?search=100%25')).body.notes).to.have.length(1);
    expect((await a.get('/api/notes?favorite=true')).body.notes[0].title).to.equal('Trip to Porto');
    expect((await a.get('/api/notes?shelf=Home')).body.notes[0].title).to.equal('Groceries');
  });

  it('stops two tabs from overwriting each other', async () => {
    const a = await loggedIn('a@margin.app');
    const { body } = await a.post('/api/notes').send({ title: 'Plan' });
    expect(body.note.version).to.equal(1);
    const first = await a.put(`/api/notes/${body.note.id}`).send({ title: 'Tab one', expectedVersion: 1 });
    expect(first.status).to.equal(200);
    expect(first.body.note.version).to.equal(2);
    const second = await a.put(`/api/notes/${body.note.id}`).send({ title: 'Tab two', expectedVersion: 1 });
    expect(second.status).to.equal(409);
    expect(second.body.error.code).to.equal('CONFLICT');
  });

  it('lists more than 500 notes without cutting any off', async () => {
    const a = await loggedIn('a@margin.app');
    const userId = (await a.get('/api/auth/me')).body.user.id;
    await pool.query(
      `INSERT INTO notes (user_id, title) SELECT $1, 'Note ' || g FROM generate_series(1, 501) g`, [userId],
    );
    expect((await a.get('/api/notes')).body.notes).to.have.length(501);
  });

  it('answers malformed note content with 400, not 500', async () => {
    const a = await loggedIn('a@margin.app');
    const res = await a.post('/api/notes').send({ content: { type: 'doc', content: [{ type: 'paragraph', content: 'oops' }] } });
    expect(res.status).to.equal(400);
  });

  it('rejects bad note input and unknown fields', async () => {
    const a = await loggedIn('a@margin.app');
    expect((await a.post('/api/notes').send({ paperStyle: 'neon' })).status).to.equal(400);
    expect((await a.post('/api/notes').send({ userId: 'someone-else' })).status).to.equal(400);
    expect((await a.put('/api/notes/not-a-uuid').send({ title: 'x' })).status).to.equal(404);
    expect((await a.get('/api/notes?favorite=maybe')).status).to.equal(400);
  });
});
