import { expect, test } from '@playwright/test';

const email = 'browser-admin@example.com';
const password = 'browser-test-password';

test('auth fields become editable after hydration without sending credentials', async ({ page }) => {
  let submissions = 0;
  page.on('request', request => {
    if (request.method() === 'POST' && request.url().includes('/api/auth/')) submissions++;
  });
  for (const path of ['/register', '/sign-in']) {
    await page.goto(path);
    await page.getByLabel('Email', { exact: true }).fill('hydration@example.com');
    await page.getByLabel('Contraseña', { exact: true }).fill('not-submitted-password');
    await expect(page.getByLabel('Email', { exact: true })).toHaveValue('hydration@example.com');
    await expect(page.getByLabel('Contraseña', { exact: true })).toHaveValue('not-submitted-password');
    if (path === '/register') {
      await page.getByLabel('Nombre', { exact: true }).fill('Hydration probe');
      await page.getByLabel('Confirmar contraseña', { exact: true }).fill('not-submitted-password');
      await expect(page.getByLabel('Nombre', { exact: true })).toHaveValue('Hydration probe');
      await expect(page.getByLabel('Confirmar contraseña', { exact: true })).toHaveValue('not-submitted-password');
    }
  }
  expect(submissions).toBe(0);
});

test('admin and preview reject anonymous and forged sessions', async ({ page, context }) => {
  await page.goto('/admin');
  await expect(page).toHaveURL(/\/sign-in$/);
  await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible();
  await page.goto('/admin/preview');
  await expect(page).toHaveURL(/\/sign-in$/);
  await context.addCookies([{ name: 'better-auth.session_token', value: 'forged', url: test.info().project.use.baseURL as string }]);
  await page.goto('/admin');
  await expect(page).toHaveURL(/\/sign-in$/);
});

test('login-03 pages are accessible on mobile and validate registration', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/sign-in');
  await expect(page.getByRole('link', { name: 'Lisi & Co' })).toBeVisible();
  await page.getByRole('link', { name: 'Crear cuenta' }).click();
  await expect(page).toHaveURL(/\/register$/);
  await page.getByRole('button', { name: 'Crear cuenta', exact: true }).click();
  await expect(page.getByText('Ingresá tu nombre.')).toBeVisible();
  await page.getByLabel('Nombre', { exact: true }).fill('Admin');
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill(password);
  await page.getByLabel('Confirmar contraseña', { exact: true }).fill('different-password');
  await page.getByRole('button', { name: 'Crear cuenta', exact: true }).click();
  await expect(page.getByText('Las contraseñas no coinciden.')).toBeVisible();
  await expect(page.getByLabel('Confirmar contraseña', { exact: true })).toHaveAttribute('aria-invalid', 'true');
  await page.getByRole('button', { name: 'Mostrar contraseña', exact: true }).click();
  await expect(page.getByLabel('Contraseña', { exact: true })).toHaveAttribute('type', 'text');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect(page.locator('a[href="#"]')).toHaveCount(0);
});

test('registration, protected preview, auth-page redirect and logout work end to end', async ({ page }) => {
  await page.goto('/register');
  await page.getByLabel('Nombre', { exact: true }).fill('Browser Admin');
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill(password);
  await page.getByLabel('Confirmar contraseña', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Crear cuenta', exact: true }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.frameLocator('iframe').locator('.content-preview')).toBeVisible();
  await page.goto('/sign-in');
  await expect(page).toHaveURL(/\/admin$/);
  await page.goto('/register');
  await expect(page).toHaveURL(/\/admin$/);
  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await expect(page).toHaveURL(/\/sign-in$/);
  await page.goto('/admin');
  await expect(page).toHaveURL(/\/sign-in$/);
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
  await expect(page).toHaveURL(/\/admin$/);
});

test('generic login error and restricted registration do not grant a session', async ({ page }) => {
  await page.goto('/sign-in');
  await page.getByLabel('Email', { exact: true }).fill('outsider@example.com');
  await page.getByLabel('Contraseña', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
  await expect(page.locator('[data-slot="alert"]')).toContainText('Email o contraseña incorrectos.');
  await page.goto('/register');
  await page.getByLabel('Nombre', { exact: true }).fill('Outsider');
  await page.getByLabel('Email', { exact: true }).fill('outsider@example.com');
  await page.getByLabel('Contraseña', { exact: true }).fill(password);
  await page.getByLabel('Confirmar contraseña', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Crear cuenta', exact: true }).click();
  await expect(page.locator('[data-slot="alert"]')).toContainText('No se pudo crear la cuenta con estos datos.');
  await page.goto('/admin');
  await expect(page).toHaveURL(/\/sign-in$/);
});
