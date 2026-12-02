import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

const help = 'Usage: npm run auth:migrate -- [--apply | --help]\nWithout --apply, prints the SQL plan without changing the database.\nReads DATABASE_URL, BETTER_AUTH_URL, BETTER_AUTH_SECRET and ADMIN_EMAILS.\n';
function run(args) {
  const env = { ...process.env };
  delete env.DATABASE_URL;
  delete env.BETTER_AUTH_URL;
  delete env.BETTER_AUTH_SECRET;
  return spawnSync(process.execPath, ['--import', 'tsx', 'scripts/auth-migrate.ts', ...args], { encoding: 'utf8', env });
}

test('migration help is read-only and unknown flags fail with usage', () => {
  let result = run(['--help']);
  assert.equal(result.status, 0);
  assert.equal(result.stdout, help);
  assert.equal(result.stderr, '');
  result = run(['--force']);
  assert.equal(result.status, 1);
  assert.equal(result.stdout, '');
  assert.equal(result.stderr, help);
});

test('migration refuses missing configuration before connecting', () => {
  const result = run(['--apply']);
  assert.equal(result.status, 1);
  assert.equal(result.stdout, '');
  assert.equal(result.stderr, 'Configure DATABASE_URL, BETTER_AUTH_URL and BETTER_AUTH_SECRET (at least 32 characters).\n');
});
