import { pool } from '../../src/db/pool';

export async function resetDatabase(): Promise<void> {
  await pool.query('TRUNCATE notes, users RESTART IDENTITY CASCADE');
}

export { pool };
