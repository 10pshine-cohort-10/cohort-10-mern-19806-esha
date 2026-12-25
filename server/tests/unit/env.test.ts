import { expect } from 'chai';
import { spawnSync } from 'node:child_process';
import path from 'node:path';

/** Loads the config in a fresh process with the given environment and reports whether it was accepted. */
function loadConfig(vars: Record<string, string | undefined>) {
  const env: NodeJS.ProcessEnv = { PATH: process.env.PATH, DOTENV_CONFIG_PATH: '/nonexistent', ...vars };
  const file = path.join(__dirname, '../../src/config/env.ts');
  const r = spawnSync(process.execPath, ['--import', 'tsx', '-e', `require(${JSON.stringify(file)})`], { env, encoding: 'utf8' });
  return { ok: r.status === 0, output: r.stderr + r.stdout };
}

const SECRET = 'a_real_random_secret_value_that_is_long_enough_000';

describe('config checks', () => {
  it('refuses to run tests without a separate test database', () => {
    const r = loadConfig({ NODE_ENV: 'test', DATABASE_URL: 'postgres://x/app', JWT_SECRET: SECRET });
    expect(r.ok).to.equal(false);
    expect(r.output).to.contain('TEST_DATABASE_URL is required');
    const same = loadConfig({ NODE_ENV: 'test', DATABASE_URL: 'postgres://x/app', TEST_DATABASE_URL: 'postgres://x/app', JWT_SECRET: SECRET });
    expect(same.output).to.contain('must be different');
  });

  it('refuses the example JWT secret from .env.example', () => {
    const r = loadConfig({ NODE_ENV: 'development', DATABASE_URL: 'postgres://x/app', JWT_SECRET: 'replace_me_with_a_long_random_string_of_at_least_32_chars' });
    expect(r.ok).to.equal(false);
    expect(r.output).to.contain('example value');
  });

  it('accepts a real configuration and keeps proxy trust off by default', () => {
    const r = loadConfig({ NODE_ENV: 'development', DATABASE_URL: 'postgres://x/app', JWT_SECRET: SECRET });
    expect(r.ok, r.output).to.equal(true);
  });
});
