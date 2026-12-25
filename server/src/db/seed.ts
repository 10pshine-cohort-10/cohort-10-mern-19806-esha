import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import type { PoolClient } from 'pg';
import { pool } from './pool';
import { createUserRepository } from '../repositories/userRepository';
import { createNoteService } from '../services/noteService';
import { createNoteRepository } from '../repositories/noteRepository';

/**
 * Creates a demo account with a few notes, so the app has something to show.
 * The password comes from DEMO_PASSWORD in .env; without it a random one is made and printed once.
 */
const DEMO = {
  name: 'Demo Writer',
  email: 'demo@margin.app',
  password: process.env.DEMO_PASSWORD || randomBytes(6).toString('base64url'),
};

const p = (text: string) => ({ type: 'paragraph', content: [{ type: 'text', text }] });
const h = (level: number, text: string) => ({ type: 'heading', attrs: { level }, content: [{ type: 'text', text }] });
const task = (text: string, checked: boolean) => ({
  type: 'taskItem',
  attrs: { checked },
  content: [p(text)],
});

async function seed() {
  const existing = await createUserRepository(pool).findByEmail(DEMO.email);
  if (existing) {
    console.log(`Demo user already exists: ${DEMO.email}`);
    return;
  }
  // The user and all their notes are created together: if anything fails, nothing is kept and seed can run again.
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await seedDemo(client);
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function seedDemo(db: PoolClient) {
  const users = createUserRepository(db);
  const user = await users.create({ ...DEMO, passwordHash: await bcrypt.hash(DEMO.password, 12) });
  const notes = createNoteService(createNoteRepository(db));
  await notes.create(user.id, {
    title: 'Lisbon to Porto',
    shelf: 'Travel',
    paperStyle: 'grid',
    isFavorite: true,
    content: { type: 'doc', content: [h(1, 'Lisbon to Porto'), p('Five days, slow and sunny.'), { type: 'taskList', content: [task('Passport', true), task('Sunscreen', true), task('Camera', false)] }] },
  });
  await notes.create(user.id, {
    title: 'Sunday, 20 Dec',
    shelf: 'Journal',
    paperStyle: 'lined',
    content: { type: 'doc', content: [p('Slept well, long walk at sunrise.'), p('Grateful for quiet mornings.')] },
  });
  await notes.create(user.id, {
    title: 'Groceries',
    shelf: 'Home',
    paperStyle: 'dotted',
    content: { type: 'doc', content: [{ type: 'taskList', content: [task('Eggs', true), task('Milk', true), task('Tomatoes', false), task('Fresh bread', false)] }] },
  });
  console.log(`Seeded demo user ${DEMO.email} / ${DEMO.password} with 3 notes`);
}

seed()
  .catch((err) => {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
