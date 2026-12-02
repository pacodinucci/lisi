import { test as base, expect, type BrowserContext } from '@playwright/test';

type AuthState = Awaited<ReturnType<BrowserContext['storageState']>>;

// Keep browser-local editor data isolated per context while sharing only the
// test worker's server session. Run exclusively against a disposable auth DB.
export const test = base.extend<object, { adminState: AuthState }>({
  adminState: [async ({ playwright }, provide) => {
    const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:3100';
    const client = await playwright.request.newContext({ baseURL });
    const email = process.env.PLAYWRIGHT_ADMIN_EMAIL ?? 'editor@example.com';
    const password = process.env.PLAYWRIGHT_ADMIN_PASSWORD ?? 'editor-test-password';
    let response = await client.post('/api/auth/sign-in/email', { data: { email, password } });
    if (!response.ok()) {
      response = await client.post('/api/auth/sign-up/email', { data: { name: 'Editor Test', email, password } });
    }
    expect(response.ok(), 'Configure a disposable auth database and authorize PLAYWRIGHT_ADMIN_EMAIL before browser tests').toBe(true);
    await provide(await client.storageState());
    await client.dispose();
  }, { scope: 'worker' }],
  storageState: async ({ adminState }, provide) => { await provide(adminState); },
});

export { expect };
