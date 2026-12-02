import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const schemaHelp = 'Usage: node --import tsx scripts/diagnosis-schema.ts [--apply | --help]\nWithout --apply, prints the additive SQL plan without changing the database.\nReads DATABASE_URL only when --apply is used.\n';
const retryHelp = 'Usage: node --import tsx scripts/diagnosis-pending-mail.ts [--apply | --help]\nWithout --apply, reports pending diagnoses without sending email.\nReads DATABASE_URL, and RESEND_API_KEY with --apply.\n';
const configuration = 'Configure DATABASE_URL before running this command.\n';
const applyConfiguration = 'Configure DATABASE_URL and RESEND_API_KEY before running --apply.\n';

function run(script, args, env = {}) {
  const base = { ...process.env };
  for (const key of ['DATABASE_URL', 'TEST_DATABASE_URL', 'RESEND_API_KEY', 'DIAGNOSIS_SITE_URL', 'DIAGNOSIS_FROM_EMAIL']) delete base[key];
  return spawnSync(process.execPath, ['--import', 'tsx', `scripts/${script}`, ...args], { encoding: 'utf8', env: { ...base, ...env } });
}

test('schema help and the read-only SQL plan need no database', () => {
  let result = run('diagnosis-schema.ts', ['--help']);
  assert.equal(result.status, 0);
  assert.equal(result.stdout, schemaHelp);
  assert.equal(result.stderr, '');

  result = run('diagnosis-schema.ts', []);
  assert.equal(result.status, 0);
  assert.equal(result.stderr, '');
  assert.match(result.stdout, /create table if not exists diagnosis_requests/);
  assert.match(result.stdout, /create table if not exists diagnosis_rate_limits/);
  assert.match(result.stdout, /create index if not exists diagnosis_requests_pending_idx/);
  assert.doesNotMatch(result.stdout, /\bdrop\b/i);
});

test('schema apply is explicit and refuses to run without configuration', () => {
  let result = run('diagnosis-schema.ts', ['--force']);
  assert.equal(result.status, 1);
  assert.equal(result.stdout, '');
  assert.equal(result.stderr, schemaHelp);

  result = run('diagnosis-schema.ts', ['--apply']);
  assert.equal(result.status, 1);
  assert.equal(result.stdout, '');
  assert.equal(result.stderr, configuration);
});

test('pending mail help, unknown flags and missing configuration fail closed', () => {
  let result = run('diagnosis-pending-mail.ts', ['--help']);
  assert.equal(result.status, 0);
  assert.equal(result.stdout, retryHelp);
  assert.equal(result.stderr, '');

  result = run('diagnosis-pending-mail.ts', ['--send']);
  assert.equal(result.status, 1);
  assert.equal(result.stdout, '');
  assert.equal(result.stderr, retryHelp);

  result = run('diagnosis-pending-mail.ts', []);
  assert.equal(result.status, 1);
  assert.equal(result.stdout, '');
  assert.equal(result.stderr, configuration);

  const database = 'postgres://diagnosis:not-a-real-secret@127.0.0.1:1/diagnosis';
  result = run('diagnosis-pending-mail.ts', ['--apply'], { DATABASE_URL: database });
  assert.equal(result.status, 1);
  assert.equal(result.stdout, '');
  assert.equal(result.stderr, applyConfiguration);
});

test('pending mail defaults to a dry run that never reports a send', () => {
  const source = readScript('diagnosis-pending-mail.ts');
  assert.match(source, /Dry run: no email will be sent\./);
  assert.match(source, /--apply/);
  assert.match(source, /READ_ONLY|listPending/);
});

function readScript(name) {
  return readFileSync(new URL(`../../scripts/${name}`, import.meta.url), 'utf8');
}
