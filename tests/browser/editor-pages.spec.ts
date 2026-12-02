import { expect, test } from '@playwright/test';

test('all public pages can be previewed, edited, saved and applied locally', async ({ page, context, request }) => {
  // Sign in only: never register an account or change the server database setup.
  const response = await request.post('/api/auth/sign-in/email', { data: {
    email: process.env.PLAYWRIGHT_ADMIN_EMAIL ?? 'editor@example.com',
    password: process.env.PLAYWRIGHT_ADMIN_PASSWORD ?? 'editor-test-password',
  } });
  expect(response.ok(), 'An existing authorized test account is required; this test never registers users').toBe(true);
  await context.addCookies((await request.storageState()).cookies);
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/admin');
  await expect(page.getByRole('status')).toContainText('Borrador local cargado.');
  await page.getByRole('button', { name: 'Contenido', exact: true }).click();
  const preview = page.frameLocator('iframe');
  const pages = [
    ['Coaching', 'coaching'], ['Talleres', 'talleres'], ['Eventos', 'eventos'],
    ['Transición de carrera', 'transicion-de-carrera'], ['Sobre mí', 'sobre-mi'],
    ['Contacto', 'contacto'], ['Diagnóstico inicial', 'diagnostico-inicial'],
  ];
  for (const [label, slug] of pages) {
    await page.getByRole('button', { name: label, exact: true }).click();
    await expect(page.locator('.admin-header h1')).toHaveText(`Contenido / ${label}`);
    await expect(page.getByRole('link', { name: `Preview de ${label.toLowerCase()}`, exact: true })).toHaveAttribute('href', `/${slug}`);
    await page.locator('#slot-picker').selectOption(`page.${slug}.title`);
    await page.locator('#content-value').fill(`Edited ${label}`);
    await expect(preview.locator(`[data-content-id="page.${slug}.title"]`)).toHaveText(`Edited ${label}`);
  }
  await expect(preview.getByRole('button', { name: /enviar/i })).toBeDisabled();
  await page.getByRole('button', { name: 'Aplicar local', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Aplicado localmente.');
  const publicPage = await context.newPage();
  await publicPage.goto('/coaching');
  await expect(publicPage.getByRole('heading', { level: 1 })).toHaveText('Edited Coaching');
  await publicPage.reload();
  await expect(publicPage.getByRole('heading', { level: 1 })).toHaveText('Edited Coaching');
  await page.reload();
  await expect(page.getByRole('status')).toContainText('Borrador local cargado.');
  await page.getByRole('button', { name: 'Contenido', exact: true }).click();
  await page.getByRole('button', { name: 'Coaching', exact: true }).click();
  await expect(page.locator('#content-value')).toHaveValue('Edited Coaching');
  await page.getByRole('button', { name: 'Footer', exact: true }).click();
  await page.locator('#slot-picker').selectOption('page.footer.tagline');
  await expect(preview.locator('[data-content-id="page.footer.tagline"]')).toBeVisible();
  await page.getByRole('button', { name: 'Agregar texto', exact: true }).click();
  await page.locator('#content-value').fill('Commercial footer extra');
  await expect(preview.locator('[data-content-id^="extra-"][data-selected="true"]')).toHaveText('Commercial footer extra');
  await expect(page.getByRole('link', { name: 'Preview de footer', exact: true })).toHaveAttribute('href', '/contacto');
  expect(errors).toEqual([]);
});
