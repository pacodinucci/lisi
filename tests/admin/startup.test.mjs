import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const { scripts } = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));

test('auth migration loads .env before optional .env.local overrides', () => {
  assert.equal(scripts['auth:migrate'], 'node --env-file-if-exists=.env --env-file-if-exists=.env.local --import tsx scripts/auth-migrate.ts');
});

for (const command of ['dev', 'start']) {
  test(`npm ${command} explicitly starts Next.js on port 3100`, () => {
    assert.equal(scripts[command], `next ${command} --port 3100`);
  });
}
