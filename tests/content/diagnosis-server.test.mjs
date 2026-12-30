import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { diagnosisFields } from '../../src/modules/diagnosis/model.ts';
import {
  createDiagnosisHandler,
  createDiagnosisPostFromEnvironment,
  loadDiagnosisConfig,
  createResendProvider,
  DIAGNOSIS_RECIPIENT,
  DIAGNOSIS_RESEND_SAFE_RETRY_MS,
  DIAGNOSIS_DISPATCH_LEASE_MS,
  DIAGNOSIS_RATE_LIMIT,
  diagnosisIdempotencyKey,
  diagnosisSchemaStatements,
} from '../../src/modules/diagnosis/server/index.ts';

const SITE = 'https://lisi.test';
const ENDPOINT = `${SITE}/api/diagnosis`;
const UUID = '3f2504e0-4f89-41d3-9a0c-0305e82c3301';
const UUID_B = '3f2504e0-4f89-41d3-9a0c-0305e82c3302';
const UUID_C = '3f2504e0-4f89-41d3-9a0c-0305e82c3303';
const CONFIG = {
  databaseUrl: 'postgres://diagnosis:not-a-real-secret@127.0.0.1:5432/diagnosis',
  siteOrigin: SITE,
  resendApiKey: 're_test_key',
  fromEmail: 'diagnostico@lisi.test',
};

function fields(overrides = {}) {
  return {
    name: 'Ana Pérez',
    organization: 'Organización de prueba',
    role: 'Directora',
    location: 'Montevideo, Uruguay',
    email: 'visitor@example.com',
    whatsapp: '+54 9 11 3074-5282',
    need: 'Coaching individual',
    teamSize: '8',
    challenge: 'El equipo perdió el rumbo.',
    expectedResult: 'Alinear prioridades.',
    modality: 'online',
    referral: 'Instagram',
    ...overrides,
  };
}

function payload(overrides = {}) {
  return { requestId: UUID, fields: fields(), consent: true, website: '', ...overrides };
}

function post(body, { origin = SITE, referer = null, contentType = 'application/json', method = 'POST', raw } = {}) {
  const headers = {};
  if (origin !== null) headers.origin = origin;
  if (referer) headers.referer = `${referer}/diagnostico-inicial`;
  if (contentType !== null) headers['content-type'] = contentType;
  return new Request(ENDPOINT, { method, headers, ...(method === 'GET' ? {} : { body: raw ?? JSON.stringify(body) }) });
}

function createStoreDouble({ limit = DIAGNOSIS_RATE_LIMIT.max, timeline = [] } = {}) {
  const events = [];
  const rows = new Map();
  const calls = { register: 0, claim: 0, sent: 0, failed: 0 };
  const state = { events, rows, calls, counter: 0 };
  const store = {
    state,
    async register({ requestId, fields: data, email, now }) {
      calls.register += 1;
      state.events.push('register');
      timeline.push('register');
      const existing = rows.get(requestId);
      if (existing) return existing.payload === JSON.stringify(data)
        ? { kind: 'duplicate', delivery: existing.delivery, createdAt: existing.createdAt }
        : { kind: 'conflict' };
      if (state.counter >= limit) return { kind: 'rate_limited' };
      state.counter += 1;
      rows.set(requestId, { payload: JSON.stringify(data), delivery: 'pending', createdAt: now, email, attempts: 0, leaseUntil: 0, reason: null, sentAt: null });
      timeline.push('stored');
      return { kind: 'created' };
    },
    async claimDelivery({ requestId, now, safeRetryMs = DIAGNOSIS_RESEND_SAFE_RETRY_MS, leaseMs = DIAGNOSIS_DISPATCH_LEASE_MS }) {
      calls.claim += 1;
      const row = rows.get(requestId);
      if (!row) return { kind: 'missing' };
      if (row.delivery === 'sent') return { kind: 'sent' };
      if (now.getTime() - row.createdAt.getTime() > safeRetryMs) return { kind: 'expired' };
      if (row.leaseUntil > now.getTime()) return { kind: 'busy' };
      row.leaseUntil = now.getTime() + leaseMs;
      timeline.push('claim');
      return { kind: 'claimed', token: `token-${requestId}-${row.attempts}`, email: row.email };
    },
    async markSent({ requestId, now }) {
      calls.sent += 1;
      const row = rows.get(requestId);
      row.delivery = 'sent';
      row.sentAt = now;
      row.leaseUntil = 0;
      timeline.push('sent');
    },
    async markFailed({ requestId, now, reason }) {
      calls.failed += 1;
      const row = rows.get(requestId);
      row.attempts += 1;
      row.reason = reason;
      row.lastAttemptAt = now;
      row.leaseUntil = 0;
      timeline.push('failed');
    },
  };
  return store;
}

function createProviderDouble({ timeline = [] } = {}) {
  const calls = [];
  const state = { calls, mode: 'ok', delay: 0 };
  return {
    state,
    async send(input) {
      calls.push(input);
      timeline.push('send');
      if (state.delay) await new Promise(resolve => setTimeout(resolve, state.delay));
      return state.mode === 'ok' ? { ok: true } : { ok: false, reason: `provider-status-${state.mode}` };
    },
  };
}

function wiring({ now = () => new Date('2026-01-05T12:00:00.000Z'), limit, store = null, provider = null } = {}) {
  const timeline = [];
  const selectedStore = store ?? createStoreDouble({ timeline, ...(limit === undefined ? {} : { limit }) });
  const selectedProvider = provider ?? createProviderDouble({ timeline });
  const handler = createDiagnosisHandler({ store: selectedStore, provider: selectedProvider, config: CONFIG, now });
  return { handler, store: selectedStore, provider: selectedProvider, timeline };
}

async function assertNoSideEffects(store, provider) {
  assert.equal(store.state.calls.register, 0);
  assert.equal(store.state.calls.claim, 0);
  assert.equal(store.state.rows.size, 0);
  assert.equal(provider.state.calls.length, 0);
  assert.equal(store.state.counter, 0);
}

async function readJson(response) {
  const raw = await response.text();
  assert.equal(response.headers.get('cache-control'), 'no-store');
  return { raw, body: JSON.parse(raw) };
}

test('diagnosis configuration is server-only, complete and fails closed', () => {
  const env = { DATABASE_URL: CONFIG.databaseUrl, DIAGNOSIS_SITE_URL: SITE, RESEND_API_KEY: CONFIG.resendApiKey, DIAGNOSIS_FROM_EMAIL: CONFIG.fromEmail };
  assert.deepEqual(loadDiagnosisConfig(env), CONFIG);
  for (const key of Object.keys(env)) {
    const partial = { ...env };
    delete partial[key];
    assert.equal(loadDiagnosisConfig(partial), null, key);
    assert.equal(loadDiagnosisConfig({ ...env, [key]: '   ' }), null, key);
  }
  assert.equal(loadDiagnosisConfig({ ...env, DIAGNOSIS_SITE_URL: 'lisi.test' }), null);
  assert.equal(loadDiagnosisConfig({ ...env, DIAGNOSIS_FROM_EMAIL: 'lisigonzalez59' }), null);
  assert.equal(loadDiagnosisConfig({}), null);
  assert.equal(DIAGNOSIS_RECIPIENT, 'lisigonzalez59@gmail.com');
});

test('missing production setup answers 503 without touching storage or the provider', async () => {
  const handler = createDiagnosisPostFromEnvironment({});
  const response = await handler(post(payload()));
  assert.equal(response.status, 503);
  const { body, raw } = await readJson(response);
  assert.deepEqual(Object.keys(body).sort(), ['message', 'ok']);
  assert.equal(body.ok, false);
  assert.equal(raw.includes('Ana Pérez'), false);
  assert.equal(raw.includes(CONFIG.databaseUrl), false);
  const partial = createDiagnosisPostFromEnvironment({ DATABASE_URL: CONFIG.databaseUrl, DIAGNOSIS_SITE_URL: SITE, RESEND_API_KEY: CONFIG.resendApiKey });
  assert.equal((await partial(post(payload()))).status, 503);
});

test('unsupported methods, foreign origins and missing origins are rejected before any write', async () => {
  const { handler, store, provider } = wiring();
  let response = await handler(post(payload(), { method: 'GET' }));
  assert.equal(response.status, 405);
  assert.equal(response.headers.get('allow'), 'POST');
  assert.equal((await readJson(response)).body.ok, false);
  response = await handler(post(payload(), { origin: 'https://evil.test' }));
  assert.equal(response.status, 403);
  assert.equal((await readJson(response)).body.ok, false);
  response = await handler(post(payload(), { origin: null }));
  assert.equal(response.status, 403);
  await assertNoSideEffects(store, provider);
});

test('a browser Referer on the configured origin is accepted when Origin is absent', async () => {
  const { handler, store, provider } = wiring();
  const response = await handler(post(payload(), { origin: null, referer: SITE }));
  assert.equal(response.status, 200);
  assert.equal(store.state.rows.size, 1);
  assert.equal(provider.state.calls.length, 1);
});

test('transport errors use 413, 415 and 400 without side effects', async () => {
  const { handler, store, provider } = wiring();
  const cases = [
    [post(payload(), { contentType: 'text/plain' }), 415],
    [post(payload(), { raw: '{' }), 400],
    [post(payload(), { raw: 'null' }), 400],
    [post(payload(), { raw: '[]' }), 400],
    [post(payload(), { raw: '' }), 400],
    [post({ ...payload(), requestId: undefined }), 400],
    [post({ ...payload(), requestId: 'no-es-un-uuid' }), 400],
    [post({ ...payload(), requestId: 42 }), 400],
    [post({ ...payload(), consent: 'si' }), 400],
    [post({ ...payload(), website: ['spam'] }), 400],
    [post(payload({ challenge: 'a'.repeat(20000) })), 413],
  ];
  for (const [request, status] of cases) {
    const response = await handler(request);
    assert.equal(response.status, status);
    const { body, raw } = await readJson(response);
    assert.equal(body.ok, false);
    assert.equal(raw.includes('Ana Pérez'), false);
    assert.equal(raw.includes('visitor@example.com'), false);
  }
  await assertNoSideEffects(store, provider);
});

test('the website honeypot is rejected with 403 and no side effects', async () => {
  const { handler, store, provider } = wiring();
  const response = await handler(post(payload({ website: 'https://spam.example' })));
  assert.equal(response.status, 403);
  assert.equal((await readJson(response)).body.ok, false);
  await assertNoSideEffects(store, provider);
});

test('invalid or unconsented data answers 422 with field errors and no side effects', async () => {
  const { handler, store, provider } = wiring();
  let response = await handler(post(payload({ consent: false })));
  assert.equal(response.status, 422);
  let { body, raw } = await readJson(response);
  assert.equal(body.ok, false);
  assert.ok(body.errors.consent);
  assert.equal(raw.includes('Ana Pérez'), false);

  response = await handler(post({ ...payload(), consent: undefined }));
  assert.equal(response.status, 422);
  assert.ok((await readJson(response)).body.errors.consent);

  response = await handler(post(payload({ fields: { ...fields(), name: '  ' } })));
  assert.equal(response.status, 422);
  ({ body, raw } = await readJson(response));
  assert.equal(body.errors.name, 'Este campo es obligatorio.');
  assert.equal(raw.includes('visitor@example.com'), false);

  response = await handler(post(payload({ fields: { ...fields(), email: '', whatsapp: '' } })));
  assert.equal(response.status, 422);
  body = (await readJson(response)).body;
  assert.equal(body.errors.email, undefined);
  assert.ok(body.errors.whatsapp);

  response = await handler(post({ ...payload(), fields: undefined }));
  assert.equal(response.status, 422);
  assert.equal((await readJson(response)).body.ok, false);
  await assertNoSideEffects(store, provider);
});

test('P2 rejects email-only and noninternational WhatsApp without writes, counters or notifications', async () => {
  const { handler, store, provider } = wiring();
  for (const whatsapp of ['', '612345678', '+012345678']) {
    const response = await handler(post(payload({ fields: fields({ whatsapp }) })));
    assert.equal(response.status, 422);
    assert.deepEqual((await readJson(response)).body, {
      ok: false,
      message: 'Revisa los datos de la reunión inicial.',
      errors: { whatsapp: whatsapp ? 'Ingresa un WhatsApp válido, con código de país.' : 'Este campo es obligatorio.' },
    });
    await assertNoSideEffects(store, provider);
  }
});

test('a valid request is stored before the notification and answers 200 sent', async () => {
  const { handler, store, provider, timeline } = wiring();
  const response = await handler(post(payload()));
  assert.equal(response.status, 200);
  const { body, raw } = await readJson(response);
  assert.deepEqual(body, { ok: true, requestId: UUID, delivery: 'sent' });
  assert.deepEqual(Object.keys(body).sort(), ['delivery', 'ok', 'requestId']);
  assert.equal(raw.includes('Ana Pérez'), false);
  assert.equal(raw.includes('visitor@example.com'), false);
  assert.equal(raw.includes('30745282'), false);
  assert.ok(timeline.indexOf('stored') < timeline.indexOf('send'), 'durable storage must happen before the email');
  assert.deepEqual(store.state.events, ['register']);
  assert.equal(store.state.rows.size, 1);
  assert.equal(provider.state.calls.length, 1);
  const call = provider.state.calls[0];
  assert.equal(call.idempotencyKey, `diagnosis-${UUID}`);
  assert.equal(call.idempotencyKey, diagnosisIdempotencyKey(UUID));
  assert.equal(call.email.to, DIAGNOSIS_RECIPIENT);
  assert.equal(call.email.from, CONFIG.fromEmail);
  assert.equal(call.email.replyTo, 'visitor@example.com');
  assert.equal(call.email.subject, 'Solicitud de reunión inicial — Coaching individual');
  for (const field of diagnosisFields) assert.ok(call.email.text.includes(field.label), field.name);
  assert.ok(call.email.text.includes(UUID));
  assert.ok(call.email.text.includes('Ana Pérez'));
  assert.equal(store.state.rows.get(UUID).delivery, 'sent');
});

test('requests without a visitor email carry no reply-to header value', async () => {
  const { handler, provider } = wiring();
  const response = await handler(post(payload({ fields: fields({ email: '', whatsapp: '+54 9 11 3074-5282' }) })));
  assert.equal(response.status, 200);
  assert.equal(provider.state.calls[0].email.replyTo, undefined);
});

test('the request id is normalized before storage and retrieval', async () => {
  const { handler, store, provider } = wiring();
  const response = await handler(post(payload({ requestId: UUID.toUpperCase() })));
  assert.equal(response.status, 200);
  assert.equal((await readJson(response)).body.requestId, UUID);
  assert.equal(store.state.rows.has(UUID), true);
  assert.equal(provider.state.calls[0].idempotencyKey, `diagnosis-${UUID}`);
});

test('provider failures keep the stored request pending and retry with the durable snapshot', async () => {
  const { handler, store, provider } = wiring();
  provider.state.mode = '500';
  let response = await handler(post(payload()));
  assert.equal(response.status, 202);
  let body = (await readJson(response)).body;
  assert.deepEqual(body, { ok: true, requestId: UUID, delivery: 'pending' });
  const row = store.state.rows.get(UUID);
  assert.equal(row.delivery, 'pending');
  assert.equal(row.attempts, 1);
  assert.equal(row.reason, 'provider-status-500');
  assert.equal(provider.state.calls.length, 1);

  provider.state.mode = 'ok';
  const changed = createDiagnosisHandler({
    store,
    provider,
    config: { ...CONFIG, fromEmail: 'otro-remitente@lisi.test', siteOrigin: SITE },
    now: () => new Date('2026-01-05T13:00:00.000Z'),
  });
  response = await changed(post(payload()));
  assert.equal(response.status, 200);
  body = (await readJson(response)).body;
  assert.equal(body.delivery, 'sent');
  assert.equal(provider.state.calls.length, 2);
  assert.equal(provider.state.calls[1].idempotencyKey, provider.state.calls[0].idempotencyKey);
  assert.deepEqual(provider.state.calls[1].email, provider.state.calls[0].email);
  assert.equal(provider.state.calls[1].email.from, CONFIG.fromEmail);
  assert.equal(store.state.rows.get(UUID).delivery, 'sent');

  response = await handler(post(payload()));
  assert.equal(response.status, 200);
  assert.equal(provider.state.calls.length, 2, 'a delivered request is never sent twice');
});

test('the same request id with a different payload is a 409 conflict', async () => {
  const { handler, store, provider } = wiring();
  await handler(post(payload()));
  const response = await handler(post(payload({ fields: fields({ name: 'Otra Persona' }) })));
  assert.equal(response.status, 409);
  const { body, raw } = await readJson(response);
  assert.equal(body.ok, false);
  assert.equal(raw.includes('Otra Persona'), false);
  assert.equal(provider.state.calls.length, 1);
  assert.equal(store.state.rows.size, 1);
  assert.equal(store.state.rows.get(UUID).payload.includes('Ana Pérez'), true);
});

test('new requests are rate limited without changing the counter or storing the request', async () => {
  const { handler, store, provider } = wiring({ limit: 2 });
  assert.equal((await handler(post(payload({ requestId: UUID })))).status, 200);
  assert.equal((await handler(post(payload({ requestId: UUID_B })))).status, 200);
  assert.equal(store.state.counter, 2);
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const response = await handler(post(payload({ requestId: UUID_C })));
    assert.equal(response.status, 429);
    const { body } = await readJson(response);
    assert.equal(body.ok, false);
    assert.ok(Number(response.headers.get('retry-after')) > 0);
  }
  assert.equal(store.state.counter, 2);
  assert.equal(store.state.rows.has(UUID_C), false);
  assert.equal(provider.state.calls.length, 2);
  assert.equal((await handler(post(payload({ requestId: UUID })))).status, 200, 'replays stay idempotent under the limit');
  assert.equal(provider.state.calls.length, 2);
});

test('pending requests older than the 23h safe retry bound are never resent', async () => {
  const start = new Date('2026-01-05T12:00:00.000Z');
  let clock = start;
  const { handler, store, provider } = wiring({ now: () => clock });
  provider.state.mode = '500';
  assert.equal((await handler(post(payload()))).status, 202);
  assert.equal(provider.state.calls.length, 1);

  provider.state.mode = 'ok';
  clock = new Date(start.getTime() + DIAGNOSIS_RESEND_SAFE_RETRY_MS - 1);
  assert.equal((await handler(post(payload()))).status, 200);
  assert.equal(provider.state.calls.length, 2);

  const late = wiring();
  late.provider.state.mode = '500';
  assert.equal((await late.handler(post(payload()))).status, 202);
  const lateClock = new Date(start.getTime() + DIAGNOSIS_RESEND_SAFE_RETRY_MS + 1);
  const lateHandler = createDiagnosisHandler({ store: late.store, provider: late.provider, config: CONFIG, now: () => lateClock });
  late.provider.state.mode = 'ok';
  const response = await lateHandler(post(payload()));
  assert.equal(response.status, 202);
  assert.equal((await readJson(response)).body.delivery, 'pending');
  assert.equal(late.provider.state.calls.length, 1, 'no email is created outside the provider idempotency window');
  assert.equal(late.store.state.rows.get(UUID).delivery, 'pending');
});

test('concurrent duplicate dispatch serializes to a single provider call', async () => {
  const timeline = [];
  const store = createStoreDouble({ timeline });
  const provider = createProviderDouble({ timeline });
  provider.state.delay = 15;
  const handler = createDiagnosisHandler({ store, provider, config: CONFIG });
  const responses = await Promise.all([handler(post(payload())), handler(post(payload()))]);
  assert.deepEqual(responses.map(response => response.status).sort(), [200, 202]);
  assert.equal(provider.state.calls.length, 1);
  assert.equal(store.state.rows.size, 1);
  assert.equal(timeline.filter(entry => entry === 'stored').length, 1);
  assert.equal(timeline.filter(entry => entry === 'send').length, 1);
});

test('storage failures answer 503 with no PII and no email', async () => {
  const provider = createProviderDouble();
  const store = { ...createStoreDouble(), register: async () => { throw new Error('database is unavailable'); } };
  const handler = createDiagnosisHandler({ store, provider, config: CONFIG });
  const response = await handler(post(payload()));
  assert.equal(response.status, 503);
  const { body, raw } = await readJson(response);
  assert.deepEqual(Object.keys(body).sort(), ['message', 'ok']);
  assert.equal(raw.includes('Ana Pérez'), false);
  assert.equal(provider.state.calls.length, 0);
});

test('the shipped route exposes POST only and the handler never logs visitor data', () => {
  const route = readFileSync(new URL('../../src/app/api/diagnosis/route.ts', import.meta.url), 'utf8');
  assert.match(route, /export (async )?function POST/);
  assert.doesNotMatch(route, /export (async )?function (GET|PUT|DELETE|PATCH)/);
  assert.doesNotMatch(route, /export\s+const\s+dynamic\s*=/);
  const server = ['handler.ts', 'resend.ts', 'store.ts', 'email.ts'].map(file => readFileSync(new URL(`../../src/modules/diagnosis/server/${file}`, import.meta.url), 'utf8')).join('\n');
  assert.doesNotMatch(server, /console\.(log|info|warn|error|debug)/);
});

test('the additive schema keeps receipts, snapshots and the atomic rate-limit window', () => {
  const sql = diagnosisSchemaStatements.join('\n');
  assert.ok(diagnosisSchemaStatements.length >= 3);
  for (const statement of diagnosisSchemaStatements) assert.match(statement, /^create (table|index) if not exists/i);
  assert.match(sql, /create table if not exists diagnosis_requests/);
  assert.match(sql, /request_id uuid primary key/);
  assert.match(sql, /payload_digest text not null/);
  assert.match(sql, /email_snapshot jsonb not null/);
  assert.match(sql, /delivery_status text not null/);
  assert.match(sql, /create table if not exists diagnosis_rate_limits/);
  assert.doesNotMatch(sql, /\bdrop\b/i);
  assert.equal(DIAGNOSIS_RATE_LIMIT.max > 0, true);
  assert.equal(DIAGNOSIS_RESEND_SAFE_RETRY_MS, 23 * 60 * 60 * 1000);
});

function fakeResend({ status = 200, throws = false, body = '{"id":"mail_test"}' } = {}) {
  const requests = [];
  const fetchImpl = async (url, init) => {
    requests.push({ url, init });
    if (throws) throw new Error('network down');
    return new Response(body, { status, headers: { 'content-type': 'application/json' } });
  };
  return { requests, fetchImpl };
}

const email = { from: 'diagnostico@lisi.test', to: DIAGNOSIS_RECIPIENT, subject: 'Solicitud de reunión inicial — Taller', text: 'Cuerpo', replyTo: 'visitor@example.com' };

test('the Resend provider uses the documented API, headers and payload', async () => {
  const { requests, fetchImpl } = fakeResend();
  const provider = createResendProvider({ apiKey: 're_test_key', fetch: fetchImpl });
  const result = await provider.send({ idempotencyKey: `diagnosis-${UUID}`, email });
  assert.deepEqual(result, { ok: true });
  assert.equal(requests.length, 1);
  assert.equal(requests[0].url, 'https://api.resend.com/emails');
  assert.equal(requests[0].init.method, 'POST');
  assert.equal(requests[0].init.headers.Authorization, 'Bearer re_test_key');
  assert.equal(requests[0].init.headers['Idempotency-Key'], `diagnosis-${UUID}`);
  assert.equal(requests[0].init.headers['Content-Type'], 'application/json');
  assert.deepEqual(JSON.parse(requests[0].init.body), {
    from: 'diagnostico@lisi.test',
    to: [DIAGNOSIS_RECIPIENT],
    subject: 'Solicitud de reunión inicial — Taller',
    text: 'Cuerpo',
    reply_to: 'visitor@example.com',
  });

  const withoutReplyTo = createResendProvider({ apiKey: 're_test_key', fetch: fakeResend().fetchImpl });
  const { replyTo, ...rest } = email;
  assert.deepEqual(await withoutReplyTo.send({ idempotencyKey: 'diagnosis-x', email: rest }), { ok: true });
});

test('the Resend provider reports failures without echoing provider payloads', async () => {
  const provider = (options) => createResendProvider({ apiKey: 're_test_key', fetch: fakeResend(options).fetchImpl });
  assert.deepEqual(await provider({ status: 401 }).send({ idempotencyKey: 'k', email }), { ok: false, reason: 'provider-status-401' });
  assert.deepEqual(await provider({ status: 429 }).send({ idempotencyKey: 'k', email }), { ok: false, reason: 'provider-status-429' });
  assert.deepEqual(await provider({ status: 200, throws: true }).send({ idempotencyKey: 'k', email }), { ok: false, reason: 'provider-unreachable' });
  assert.deepEqual(await provider({ status: 201 }).send({ idempotencyKey: 'k', email }), { ok: true });
});

test('the idempotency key is stable per request id and stays within provider limits', () => {
  assert.equal(diagnosisIdempotencyKey(UUID), `diagnosis-${UUID}`);
  assert.equal(diagnosisIdempotencyKey(UUID.toUpperCase()), `diagnosis-${UUID}`);
  assert.ok(diagnosisIdempotencyKey(UUID).length <= 256);
});
