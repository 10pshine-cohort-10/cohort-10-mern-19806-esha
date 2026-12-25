/**
 * Runs before any test file. Puts the app in test mode, points it at the test
 * database, and makes sure the tables exist.
 */
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET ??= 'test_secret_that_is_long_enough_for_jwt_signing_123';

export const mochaHooks = {
  async beforeAll(this: Mocha.Context) {
    this.timeout(20000);
    const { pool } = require('../src/db/pool') as typeof import('../src/db/pool');
    const { runMigrations } = require('../src/db/migrator') as typeof import('../src/db/migrator');
    await runMigrations(pool);
  },
  async afterAll() {
    const { pool } = require('../src/db/pool') as typeof import('../src/db/pool');
    await pool.end();
  },
};
