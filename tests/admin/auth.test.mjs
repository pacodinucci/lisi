import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Pool } from 'pg';
import { getMigrations } from 'better-auth/db/migration';
import { createAuthentication, isAuthorizedEmail } from '../../src/lib/auth-config.ts';

const url = 'http://localhost:3100';
const password = 'a-valid-test-password';
const database = process.env.TEST_DATABASE_URL;

test('email authorization is exact, normalized and fails closed', () => {
  assert.equal(isAuthorizedEmail(' Admin@Example.com ', 'admin@example.com, second@example.com'), true);
  assert.equal(isAuthorizedEmail('attacker@example.com', 'admin@example.com'), false);
  assert.equal(isAuthorizedEmail('admin@example.com.attacker.test', 'admin@example.com'), false);
  assert.equal(isAuthorizedEmail('admin@example.com', ''), false);
});

test('Better Auth public handler: restricted registration, credentials, sessions and logout', { skip: !database }, async () => {
  const control = new Pool({ connectionString: database });
  const schema = `auth_test_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  await control.query(`CREATE SCHEMA "${schema}"`);
  const pool = new Pool({ connectionString: database, options: `-c search_path=${schema}` });
  let allowedEmails = 'admin@example.com, second@example.com';
  const auth = createAuthentication({ pool, secret: 'isolated-test-secret-at-least-thirty-two-characters', baseURL: url, allowedEmails: () => allowedEmails });
  try {
    const migrations = await getMigrations(auth.options);
    await migrations.runMigrations();
    const call = (path, body, cookie, origin = url) => auth.handler(new Request(`${url}/api/auth${path}`, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { 'content-type': 'application/json', origin, ...(cookie ? { cookie } : {}) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    }));
    const signup = (email, extra = {}) => call('/sign-up/email', { name: 'Admin', email, password, ...extra });
    const sessionCookie = response => response.headers.getSetCookie().map(item => item.split(';')[0]).join('; ');
    const assertNoUser = async email => {
      const response = await call('/sign-in/email', { email, password });
      assert.equal(response.status, 401);
      assert.equal((await response.json()).message, 'Invalid email or password');
    };

    let response = await signup('outsider@example.com', { role: 'admin' });
    assert.equal(response.status, 403);
    assert.equal((await response.json()).message, 'Registration is not available for these details');
    assert.equal(response.headers.get('set-cookie'), null);
    await assertNoUser('outsider@example.com');

    response = await signup('second@example.com', { password: 'short' });
    assert.equal(response.status, 400);
    assert.equal(response.headers.get('set-cookie'), null);
    await assertNoUser('second@example.com');
    response = await signup('second@example.com', { name: '   ' });
    assert.equal(response.status, 400);
    await assertNoUser('second@example.com');

    response = await signup('admin@example.com');
    assert.equal(response.status, 200);
    const cookie = sessionCookie(response);
    assert.match(cookie, /session_token=/);
    let sessionResponse = await call('/get-session', undefined, cookie);
    assert.equal(sessionResponse.status, 200);
    const session = await sessionResponse.json();
    assert.equal(session.user.email, 'admin@example.com');
    assert.equal(isAuthorizedEmail(session.user.email, allowedEmails), true);
    assert.ok(new Date(session.session.expiresAt).getTime() > Date.now() + 6 * 86400_000);

    response = await signup('admin@example.com');
    assert.equal(response.status, 422);
    assert.equal(response.headers.get('set-cookie'), null);
    response = await call('/sign-in/email', { email: 'admin@example.com', password: 'wrong-password' });
    assert.equal(response.status, 401);
    assert.equal((await response.json()).message, 'Invalid email or password');
    await assertNoUser('unknown@example.com');
    sessionResponse = await call('/get-session', undefined, 'better-auth.session_token=forged');
    assert.equal(await sessionResponse.json(), null);

    response = await call('/sign-in/email', { email: 'admin@example.com', password }, undefined, 'https://attacker.example');
    assert.equal(response.status, 403);
    assert.equal(response.headers.get('set-cookie'), null);

    allowedEmails = '';
    assert.equal(isAuthorizedEmail(session.user.email, allowedEmails), false);
    response = await call('/sign-in/email', { email: 'admin@example.com', password });
    assert.equal(response.status, 401);
    assert.equal(response.headers.get('set-cookie'), null);
    allowedEmails = 'admin@example.com';
    response = await call('/sign-in/email', { email: 'admin@example.com', password });
    assert.equal(response.status, 200);
    const loginCookie = sessionCookie(response);
    response = await call('/sign-out', {}, loginCookie);
    assert.equal(response.status, 200);
    assert.equal((await response.json()).success, true);
    sessionResponse = await call('/get-session', undefined, loginCookie);
    assert.equal(await sessionResponse.json(), null);
    // Previously issued independent sessions remain usable until individually revoked.
    sessionResponse = await call('/get-session', undefined, cookie);
    assert.equal((await sessionResponse.json()).user.email, 'admin@example.com');
  } finally {
    await pool.end();
    await control.query(`DROP SCHEMA "${schema}" CASCADE`);
    await control.end();
  }
});
