import { expect, test, type Page } from '@playwright/test';

async function fillDiagnosis(page: Page) {
  await page.goto('/diagnostico-inicial');
  await expect(page.getByRole('button', { name: 'Solicitar diagnóstico inicial' })).toBeEnabled();
  await page.getByLabel('Nombre y apellido', { exact: false }).fill('Ana Pérez');
  await page.getByLabel('País y ciudad', { exact: false }).fill('Madrid, España');
  await page.getByLabel('Mail', { exact: true }).fill('ana@example.com');
  await page.getByLabel('¿Qué necesitas?', { exact: false }).selectOption('Coaching individual');
  await page.getByLabel('Leí cómo se usarán mis datos.', { exact: false }).check();
}

test('failure preserves data and retry identity; pending receipt enables optional WhatsApp summary', async ({ page }) => {
  const received: { requestId: string; fields: Record<string, string> }[] = [];
  await page.route('**/api/diagnosis', async route => {
    const payload = route.request().postDataJSON();
    received.push(payload);
    await route.fulfill({ status: received.length === 1 ? 503 : 202, json: received.length === 1 ? { ok: false, message: 'Unavailable' } : { ok: true, requestId: payload.requestId, delivery: 'pending' } });
  });
  await fillDiagnosis(page);
  const button = page.getByRole('button', { name: 'Solicitar diagnóstico inicial' });
  await button.click();
  await expect(page.getByText('El formulario no está disponible en este momento.', { exact: false })).toBeVisible();
  await expect(page.getByLabel('Nombre y apellido', { exact: false })).toHaveValue('Ana Pérez');
  await expect(page.getByRole('link', { name: 'Compartir diagnóstico por WhatsApp' })).toHaveCount(0);
  await button.click();
  await expect(page.getByText('Recibimos tu diagnóstico inicial', { exact: true })).toBeVisible();
  await expect(page.getByText('La notificación por correo está pendiente', { exact: false })).toBeVisible();
  expect(received).toHaveLength(2);
  expect(received[0].requestId).toBe(received[1].requestId);
  expect(Object.keys(received[1].fields)).toHaveLength(12);
  const href = await page.getByRole('link', { name: 'Compartir diagnóstico por WhatsApp' }).getAttribute('href');
  expect(new URL(href!).searchParams.get('text')).toContain('Ana Pérez');
  expect(new URL(href!).searchParams.get('text')).toContain('País y ciudad: Madrid, España');
});

test('invalid fields and missing acknowledgement do not post', async ({ page }) => {
  let posts = 0;
  await page.route('**/api/diagnosis', async route => { posts++; await route.fulfill({ status: 500 }); });
  await page.goto('/diagnostico-inicial');
  await page.getByRole('button', { name: 'Solicitar diagnóstico inicial' }).click();
  await expect(page.getByText('Revisa los campos indicados.', { exact: false })).toBeVisible();
  expect(posts).toBe(0);
});

test('no JavaScript leaves diagnosis controls disabled and no personal-data GET possible', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(`${baseURL}/diagnostico-inicial`);
  await expect(page.getByRole('button', { name: 'Solicitar diagnóstico inicial' })).toBeDisabled();
  await expect(page.locator('form.diagnosis-form')).toHaveAttribute('method', 'post');
  await expect(page.getByText('Activa JavaScript para enviar el formulario', { exact: false })).toBeVisible();
  await context.close();
});
