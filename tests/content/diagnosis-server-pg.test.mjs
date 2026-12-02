import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { Pool } from 'pg';
import { validateDiagnosis } from '../../src/modules/diagnosis/model.ts';
import {
  createDiagnosisHandler,
  createPostgresDiagnosisStore,
  diagnosisDigest,
  diagnosisSchemaStatements,
  DIAGNOSIS_RECIPIENT,
  DIAGNOSIS_RESEND_SAFE_RETRY_MS,
} from '../../src/modules/diagnosis/server/index.ts';

const database = process.env.TEST_DATABASE_URL;
const SITE = 'https://lisi.test';
const UUID_A = '11111111-1111-4111-8111-111111111111';
const UUID_B = '22222222-2222-4222-8222-222222222222';
const UUID_C = '33333333-3333-4333-8333-333333333333';
const UUID_D = '44444444-4444-4444-8444-444444444444';
const UUID_E = '55555555-5555-4555-8555-555555555555';
const UUID_F = '66666666-6666-4666-8666-666666666666';
const CONFIG = { databaseUrl: 'postgres://unused', siteOrigin: SITE, resendApiKey: 're_test_key', fromEmail: 'diagnostico@lisi.test' };

function fields(overrides = {}) {
  return {
    name: 'Ana Pérez',
    organization: 'Organización de prueba',
    role: 'Directora',
    location: 'Montevideo, Uruguay',
    email: 'visitor@example.com',
    whatsapp: '+54 9 11 3074-5282',
    need: 'Taller',
    teamSize: '8',
    challenge: 'El equipo perdió el rumbo.',
    expectedResult: 'Alinear prioridades.',
    modality: 'presencial',
    referral: 'Instagram',
    ...overrides,
  };
}

function post(requestId, data = fields()) {
  return new Request(`${SITE}/api/diagnosis`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: SITE },
    body: JSON.stringify({ requestId, fields: data, consent: true, website: '' }),
  });
}

test('postgres store persists receipts, snapshots, counters and idempotency in isolation', { skip: !database }, async () => {
  const schema = `diagnosis_test_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const control = new Pool({ connectionString: database });
  await control.query(`CREATE SCHEMA "${schema}"`);
  const scoped = `${database}${database.includes('?') ? '&' : '?'}options=${encodeURIComponent(`-c search_path=${schema}`)}`;
  const pool = new Pool({ connectionString: scoped });
  const sent = [];
  let providerMode = 'ok';
  const provider = {
    async send(input) {
      sent.push(input);
      if (providerMode !== 'ok') return { ok: false, reason: `provider-status-${providerMode}` };
      return { ok: true };
    },
  };
  const clock = new Date('2026-02-01T10:00:00.000Z');
  try {
    for (const statement of diagnosisSchemaStatements) await pool.query(statement);
    for (const statement of diagnosisSchemaStatements) await pool.query(statement);

    const limited = createPostgresDiagnosisStore(pool, { rateLimit: { windowMs: 60 * 60 * 1000, max: 2 } });
    const handler = createDiagnosisHandler({ store: limited, provider, config: CONFIG, now: () => clock });

    let response = await handler(post(UUID_A));
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ok: true, requestId: UUID_A, delivery: 'sent' });
    let request = await pool.query('select delivery_status, attempts, payload, email_snapshot, payload_digest from diagnosis_requests where request_id = $1', [UUID_A]);
    assert.equal(request.rowCount, 1);
    assert.equal(request.rows[0].delivery_status, 'sent');
    assert.equal(request.rows[0].email_snapshot.to, DIAGNOSIS_RECIPIENT);
    assert.equal(request.rows[0].email_snapshot.from, CONFIG.fromEmail);
    const normalized = validateDiagnosis(fields());
    assert.equal(normalized.ok, true);
    assert.equal(normalized.data.whatsapp, '+5491130745282');
    assert.deepEqual(request.rows[0].payload, normalized.data);
    assert.equal(request.rows[0].payload_digest, diagnosisDigest(normalized.data));
    let counter = await pool.query('select request_count from diagnosis_rate_limits');
    assert.deepEqual(counter.rows, [{ request_count: 1 }]);

    response = await handler(post(UUID_A));
    assert.equal(response.status, 200);
    assert.equal((await response.json()).delivery, 'sent');
    assert.equal(sent.length, 1);
    counter = await pool.query('select request_count from diagnosis_rate_limits');
    assert.deepEqual(counter.rows, [{ request_count: 1 }], 'replays do not change counters');
    assert.equal((await pool.query('select count(*)::int as total from diagnosis_requests')).rows[0].total, 1);

    response = await handler(post(UUID_A, fields({ name: 'Otra Persona' })));
    assert.equal(response.status, 409);
    assert.equal(sent.length, 1);

    response = await handler(post(UUID_B, fields({ name: '' })));
    assert.equal(response.status, 422);
    assert.equal((await pool.query('select count(*)::int as total from diagnosis_requests')).rows[0].total, 1);
    assert.deepEqual((await pool.query('select request_count from diagnosis_rate_limits')).rows, [{ request_count: 1 }]);

    response = await handler(post(UUID_B));
    assert.equal(response.status, 200);
    response = await handler(post(UUID_C));
    assert.equal(response.status, 429);
    assert.ok(Number(response.headers.get('retry-after')) > 0);
    assert.equal((await pool.query('select count(*)::int as total from diagnosis_requests')).rows[0].total, 2);
    assert.deepEqual((await pool.query('select request_count from diagnosis_rate_limits')).rows, [{ request_count: 2 }], 'rejected requests do not change counters');

    const old = new Date(clock.getTime() - DIAGNOSIS_RESEND_SAFE_RETRY_MS - 60 * 60 * 1000);
    await pool.query(
      'insert into diagnosis_requests (request_id, created_at, updated_at, payload, payload_digest, email_snapshot, delivery_status) values ($1, $2, $2, $3, $4, $5, $6)',
      [UUID_D, old, fields({ name: 'Persona Antigua' }), diagnosisDigest(fields({ name: 'Persona Antigua' })), JSON.stringify({ from: CONFIG.fromEmail, to: DIAGNOSIS_RECIPIENT, subject: 's', text: 't' }), 'pending'],
    );
    const expired = await limited.claimDelivery({ requestId: UUID_D, now: clock, safeRetryMs: DIAGNOSIS_RESEND_SAFE_RETRY_MS, leaseMs: 60_000 });
    assert.equal(expired.kind, 'expired');
    assert.equal(sent.length, 2);

    const generous = createPostgresDiagnosisStore(pool, { rateLimit: { windowMs: 60 * 60 * 1000, max: 50 } });
    const concurrent = createDiagnosisHandler({ store: generous, provider, config: CONFIG, now: () => clock });
    const delayed = { async send(input) { sent.push(input); await new Promise(resolve => setTimeout(resolve, 25)); return { ok: true }; } };
    const racing = createDiagnosisHandler({ store: generous, provider: delayed, config: CONFIG, now: () => clock });
    const results = await Promise.all([racing(post(UUID_E)), racing(post(UUID_E))]);
    assert.deepEqual(results.map(item => item.status).sort(), [200, 202]);
    assert.equal(sent.length, 3);
    assert.equal((await pool.query('select count(*)::int as total from diagnosis_requests where request_id = $1', [UUID_E])).rows[0].total, 1);

    providerMode = '500';
    response = await concurrent(post(UUID_F));
    assert.equal(response.status, 202);
    assert.equal((await response.json()).delivery, 'pending');
    assert.equal((await pool.query('select delivery_status, attempts from diagnosis_requests where request_id = $1', [UUID_F])).rows[0].delivery_status, 'pending');

    const env = { ...process.env, DATABASE_URL: scoped };
    delete env.RESEND_API_KEY;
    const dryRun = spawnSync(process.execPath, ['--import', 'tsx', 'scripts/diagnosis-pending-mail.ts'], { encoding: 'utf8', env });
    assert.equal(dryRun.status, 0, dryRun.stderr);
    assert.match(dryRun.stdout, /Dry run: no email will be sent\./);
    assert.ok(dryRun.stdout.includes(UUID_F));
    assert.ok(dryRun.stdout.includes(UUID_D));
    assert.equal(dryRun.stdout.includes('Ana Pérez'), false);
    assert.equal(dryRun.stdout.includes('visitor@example.com'), false);
    assert.equal(sent.length, 4);

    const applyWithoutKey = spawnSync(process.execPath, ['--import', 'tsx', 'scripts/diagnosis-pending-mail.ts', '--apply'], { encoding: 'utf8', env });
    assert.equal(applyWithoutKey.status, 1);
    assert.equal(applyWithoutKey.stdout, '');
    assert.equal(sent.length, 4);
  } finally {
    await pool.end();
    await control.query('DROP SCHEMA "' + schema + '" CASCADE');
    await control.end();
  }
});

test('25 expired receipts cannot starve one eligible pending receipt', { skip: !database }, async () => {
  const schema = `diagnosis_batch_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const control = new Pool({ connectionString: database });
  await control.query(`CREATE SCHEMA "${schema}"`);
  const scoped = `${database}${database.includes('?') ? '&' : '?'}options=${encodeURIComponent(`-c search_path=${schema}`)}`;
  const pool = new Pool({ connectionString: scoped });
  const now = new Date('2026-02-01T10:00:00Z');
  const old = new Date(now.getTime() - DIAGNOSIS_RESEND_SAFE_RETRY_MS - 3600000);
  const normalized = validateDiagnosis(fields());
  assert.equal(normalized.ok, true);
  const email = { from: CONFIG.fromEmail, to: DIAGNOSIS_RECIPIENT, subject: 'Synthetic diagnosis', text: 'Synthetic only' };
  const attempted = [];
  try {
    for (const statement of diagnosisSchemaStatements) await pool.query(statement);
    for (let index = 0; index < 25; index++) {
      const id = `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`;
      await pool.query('insert into diagnosis_requests (request_id, created_at, updated_at, payload, payload_digest, email_snapshot) values ($1,$2,$2,$3,$4,$5)', [id, old, normalized.data, diagnosisDigest(normalized.data), JSON.stringify(email)]);
    }
    const store = createPostgresDiagnosisStore(pool);
    await store.register({ requestId: UUID_A, fields: normalized.data, email, now });
    const batch = await store.listPending({ limit: 25, now });
    assert.equal(batch.length, 25);
    assert.equal(batch[0].requestId, UUID_A);
    const provider = { async send(item) { attempted.push(item.idempotencyKey); return { ok: true }; } };
    for (const item of batch) {
      const claim = await store.claimDelivery({ requestId: item.requestId, now, safeRetryMs: DIAGNOSIS_RESEND_SAFE_RETRY_MS, leaseMs: 120000 });
      if (claim.kind !== 'claimed') continue;
      assert.deepEqual(await provider.send({ idempotencyKey: item.requestId, email: claim.email }), { ok: true });
      await store.markSent({ requestId: item.requestId, now, token: claim.token });
    }
    assert.deepEqual(attempted, [UUID_A]);
    const expired = await pool.query('select delivery_status, attempts from diagnosis_requests where created_at = $1', [old]);
    assert.equal(expired.rowCount, 25);
    assert.ok(expired.rows.every(row => row.delivery_status === 'pending' && row.attempts === 0));
    assert.equal((await pool.query('select delivery_status from diagnosis_requests where request_id=$1', [UUID_A])).rows[0].delivery_status, 'sent');
  } finally {
    await pool.end();
    await control.query(`DROP SCHEMA "${schema}" CASCADE`);
    await control.end();
  }
});
