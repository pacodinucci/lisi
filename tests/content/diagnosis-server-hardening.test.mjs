import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createDiagnosisHandler } from '../../src/modules/diagnosis/server/handler.ts';
import { createResendProvider } from '../../src/modules/diagnosis/server/resend.ts';
import { createPostgresDiagnosisStore } from '../../src/modules/diagnosis/server/store.ts';
import { DIAGNOSIS_MAX_BODY_BYTES } from '../../src/modules/diagnosis/server/policy.ts';

const site = 'https://lisi.test';
const uuid = '3f2504e0-4f89-41d3-9a0c-0305e82c3301';
const config = { siteOrigin: site, databaseUrl: 'postgres://unused', resendApiKey: 'test', fromEmail: 'sender@lisi.test' };

test('oversized streamed body is cancelled before consuming more chunks or mutating state', async () => {
  let pulls = 0;
  let cancelled = false;
  let mutations = 0;
  const stream = new ReadableStream({
    pull(controller) {
      pulls++;
      if (pulls === 1) controller.enqueue(new Uint8Array(DIAGNOSIS_MAX_BODY_BYTES + 1).fill(32));
      else { controller.enqueue(new Uint8Array(100)); controller.close(); }
    },
    cancel() { cancelled = true; },
  }, { highWaterMark: 0 });
  const request = new Request(`${site}/api/diagnosis`, { method: 'POST', headers: { origin: site, 'content-type': 'application/json' }, body: stream, duplex: 'half' });
  const store = { register: async () => { mutations++; throw new Error('unexpected store call'); } };
  const provider = { send: async () => { mutations++; throw new Error('unexpected send'); } };
  const response = await createDiagnosisHandler({ store, provider, config })(request);
  assert.equal(response.status, 413);
  assert.equal((await response.json()).ok, false);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal(pulls, 1);
  assert.equal(cancelled, true);
  assert.equal(mutations, 0);
});

test('Resend request has a bounded AbortSignal without changing payload or idempotency', async () => {
  let options;
  const provider = createResendProvider({ apiKey: 'test', fetch: async (_url, init) => { options = init; return new Response('{}', { status: 200 }); } });
  const email = { from: 'sender@lisi.test', to: 'lisigonzalez59@gmail.com', subject: 'Diagnóstico', text: 'Test' };
  assert.deepEqual(await provider.send({ idempotencyKey: `diagnosis-${uuid}`, email }), { ok: true });
  assert.ok(options.signal instanceof AbortSignal);
  assert.equal(options.signal.aborted, false);
  assert.equal(options.headers['Idempotency-Key'], `diagnosis-${uuid}`);
  assert.equal(JSON.parse(options.body).text, 'Test');
});

test('concurrent insert loser reuses its checked-out client after rollback instead of exhausting the pool', async () => {
  let released = false;
  const rows = [];
  const client = {
    async query(sql) {
      rows.push(sql);
      if (sql.includes('select payload_digest')) return { rowCount: rows.filter(s => s.includes('select payload_digest')).length > 1 ? 1 : 0, rows: [{ payload_digest: '', delivery_status: 'pending', created_at: new Date() }] };
      if (sql.includes('insert into diagnosis_rate_limits')) return { rowCount: 1, rows: [{ request_count: 1 }] };
      return { rowCount: 0, rows: [] };
    },
    release() { released = true; },
  };
  const pool = { connect: async () => client, query: async () => { throw new Error('deadlock risk: requesting another pool slot while holding client'); } };
  const fields = Object.fromEntries(['name','organization','role','location','email','whatsapp','need','teamSize','challenge','expectedResult','modality','referral'].map(key => [key, '']));
  const result = await createPostgresDiagnosisStore(pool).register({ requestId: uuid, fields, email: {}, now: new Date() });
  assert.equal(result.kind, 'conflict');
  assert.equal(released, true);
  assert.equal(rows.filter(sql => sql === 'rollback').length, 1);
});

test('POST route does not export removed Cache Components route configuration', async () => {
  const route = await import('../../src/app/api/diagnosis/route.ts');
  assert.equal(typeof route.POST, 'function');
  assert.equal(Object.hasOwn(route, 'dynamic'), false);
  assert.equal(Object.hasOwn(route, 'GET'), false);
});
