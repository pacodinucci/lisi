import { expect, test, type Page } from '@playwright/test';

async function fillDiagnosis(page: Page) {
  await page.goto('/reunion-inicial');
  await expect(page.getByRole('button', { name: 'Solicitar reunión inicial' })).toBeEnabled();
  await page.getByLabel('Nombre y apellido', { exact: false }).fill('Ana Pérez');
  await page.getByLabel('País y ciudad', { exact: false }).fill('Madrid, España');
  await page.getByLabel('Mail', { exact: true }).fill('ana@example.com');
  await page.getByLabel('País / prefijo de WhatsApp', { exact: false }).selectOption('ES');
  await page.getByLabel('Número de WhatsApp', { exact: false }).fill('612 345 678');
  await page.getByLabel('¿Qué necesitas?', { exact: false }).selectOption('Coaching individual');
  await page.getByRole('checkbox', { name: 'Leí cómo se usarán mis datos.', exact: false }).check();
}

test('failure preserves data and retry identity; pending receipt enables optional WhatsApp summary', async ({ page }) => {
  const received: { requestId: string; fields: Record<string, string> }[] = [];
  await page.route('**/api/diagnosis', async route => {
    const payload = route.request().postDataJSON();
    received.push(payload);
    await route.fulfill({ status: received.length === 1 ? 503 : 202, json: received.length === 1 ? { ok: false, message: 'Unavailable' } : { ok: true, requestId: payload.requestId, delivery: 'pending' } });
  });
  await fillDiagnosis(page);
  const button = page.getByRole('button', { name: 'Solicitar reunión inicial' });
  await button.click();
  await expect(page.getByText('El formulario no está disponible en este momento.', { exact: false })).toBeVisible();
  await expect(page.getByLabel('Nombre y apellido', { exact: false })).toHaveValue('Ana Pérez');
  await expect(page.getByRole('link', { name: 'Coordinar por WhatsApp' })).toHaveCount(0);
  await button.click();
  await expect(page.getByText('¡Gracias! Recibimos tu solicitud de reunión inicial.', { exact: true })).toBeVisible();
  await expect(page.getByText('La notificación por correo está pendiente', { exact: false })).toBeVisible();
  expect(received).toHaveLength(2);
  expect(received[0].requestId).toBe(received[1].requestId);
  expect(Object.keys(received[1].fields)).toHaveLength(12);
  const href = await page.getByRole('link', { name: 'Coordinar por WhatsApp' }).getAttribute('href');
  expect(new URL(href!).searchParams.get('text')).toContain('Ana Pérez');
  expect(new URL(href!).searchParams.get('text')).toContain('País y ciudad: Madrid, España');
});

test('invalid fields and missing acknowledgement do not post', async ({ page }) => {
  let posts = 0;
  await page.route('**/api/diagnosis', async route => { posts++; await route.fulfill({ status: 500 }); });
  await page.goto('/reunion-inicial');
  await page.getByRole('button', { name: 'Solicitar reunión inicial' }).click();
  await expect(page.getByText('Revisa los campos indicados.', { exact: false })).toBeVisible();
  expect(posts).toBe(0);
});

for (const width of [1440, 390]) {
  test(`P2 sections, optional email and truthful sent confirmation at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const received: Record<string, unknown>[] = [];
    await page.route('**/api/diagnosis', async route => {
      const payload = route.request().postDataJSON();
      received.push(payload);
      await route.fulfill({ status: 200, json: { ok: true, requestId: payload.requestId, delivery: 'sent' } });
    });
    await fillDiagnosis(page);
    for (const title of ['Tus datos', 'Qué necesitas', 'Privacidad y envío']) await expect(page.getByRole('group', { name: title, exact: true })).toHaveCount(1);
    await page.getByLabel('Mail', { exact: true }).fill('');
    await page.getByRole('button', { name: 'Solicitar reunión inicial' }).click();
    await expect(page.getByText('¡Gracias! Recibimos tu solicitud de reunión inicial.', { exact: true })).toBeVisible();
    await expect(page.getByText('Todavía no hay un horario reservado.', { exact: false })).toBeVisible();
    await expect(page.getByText('Esto no confirma su entrega en la bandeja de entrada.', { exact: false })).toBeVisible();
    expect(received).toHaveLength(1);
    expect(received[0].fields).toMatchObject({ email: '', whatsapp: '+34612345678' });
    const link = page.getByRole('link', { name: 'Coordinar por WhatsApp', exact: true });
    await expect(link).toBeVisible();
    expect(new URL((await link.getAttribute('href'))!).searchParams.get('text')).toContain('WhatsApp: +34612345678');
    await expect(page.locator('iframe')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.getByLabel('Número de WhatsApp', { exact: false }).fill('611234567');
    await expect(link).toHaveCount(0);
  });
}

test('P2 validation focuses the first field, revalidates and supports another country prefix', async ({ page }) => {
  let posts = 0;
  await page.route('**/api/diagnosis', async route => {
    posts++;
    const payload = route.request().postDataJSON();
    expect(payload.fields.whatsapp).toBe('+447700900123');
    await route.fulfill({ status: 202, json: { ok: true, requestId: payload.requestId, delivery: 'pending' } });
  });
  await page.goto('/reunion-inicial');
  await page.getByRole('button', { name: 'Solicitar reunión inicial' }).click();
  await expect(page.getByLabel('Nombre y apellido', { exact: false })).toBeFocused();
  await fillDiagnosis(page);
  await page.getByLabel('País / prefijo de WhatsApp', { exact: false }).selectOption('other');
  await page.getByLabel('Código de país', { exact: false }).fill('+44');
  await page.getByLabel('Número de WhatsApp', { exact: false }).fill('+44 7700 900123');
  await page.getByRole('button', { name: 'Solicitar reunión inicial' }).click();
  await expect(page.getByLabel('Número de WhatsApp', { exact: false })).toHaveAttribute('aria-invalid', 'true');
  expect(posts).toBe(0);
  await page.getByLabel('Número de WhatsApp', { exact: false }).fill('7700 900123');
  await expect(page.getByLabel('Número de WhatsApp', { exact: false })).toHaveAttribute('aria-invalid', 'false');
  await page.getByRole('button', { name: 'Solicitar reunión inicial' }).click();
  await expect(page.getByRole('link', { name: 'Coordinar por WhatsApp', exact: true })).toBeVisible();
  expect(posts).toBe(1);
});

test('P2 in-flight submission disables controls and does not duplicate requests', async ({ page }) => {
  let posts = 0;
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/api/diagnosis', async route => {
    posts++;
    const payload = route.request().postDataJSON();
    await gate;
    await route.fulfill({ status: 200, json: { ok: true, requestId: payload.requestId, delivery: 'sent' } });
  });
  await fillDiagnosis(page);
  await page.getByRole('button', { name: 'Solicitar reunión inicial' }).click();
  await expect(page.getByRole('button', { name: 'Enviando solicitud…' })).toBeDisabled();
  await expect(page.getByLabel('Nombre y apellido', { exact: false })).toBeDisabled();
  await page.locator('form.diagnosis-form').evaluate(form => form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
  release();
  await expect(page.getByRole('link', { name: 'Coordinar por WhatsApp', exact: true })).toBeVisible();
  expect(posts).toBe(1);
});

test('no JavaScript leaves diagnosis controls disabled and no personal-data GET possible', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(`${baseURL}/reunion-inicial`);
  await expect(page.getByRole('button', { name: 'Solicitar reunión inicial' })).toBeDisabled();
  await expect(page.locator('form.diagnosis-form')).toHaveAttribute('method', 'post');
  await expect(page.getByText('Activa JavaScript para enviar el formulario', { exact: false })).toBeVisible();
  await context.close();
});
