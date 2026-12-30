import { expect, test, type Page } from '@playwright/test';
import { assistantFaqs } from '../../src/modules/assistant/content';

const launcher = (page: Page) => page.getByRole('button', { name: 'Abrir el asistente de Lisi & Co', exact: true });
const dialog = (page: Page) => page.getByRole('dialog');
const floatingWhatsApp = (page: Page) => page.getByRole('link', { name: 'Escribir a Lisi por WhatsApp', exact: true });

async function openAssistant(page: Page, path = '/coaching') {
  await page.goto(path);
  await launcher(page).click();
  await expect(dialog(page)).toBeVisible();
  return dialog(page);
}

/** Fills only the required short-diagnosis values, through the stable field ids. */
async function fillBrief(page: Page) {
  await page.locator('#brief-name').fill('Ana Pérez');
  await page.locator('#brief-country').fill('Madrid, España');
  await page.locator('#brief-need').selectOption('Coaching individual');
  await page.locator('#brief-email').fill('ana@example.com');
  await page.locator('#brief-whatsapp').fill('+34 612 345 678');
}

test('opens as a Spanish guided panel and returns focus on Escape', async ({ page }) => {
  const panel = await openAssistant(page);
  await expect(panel.getByRole('heading', { name: 'Asistente de Lisi & Co', exact: true })).toBeVisible();
  await expect(panel).not.toContainText('inteligencia artificial');
  await expect(panel).not.toContainText('escribiendo');
  await expect(panel.getByRole('button', { name: 'Cerrar', exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await expect(launcher(page)).toBeFocused();
});

test('every prepared question is navigable and pending answers stay honest', async ({ page }) => {
  const panel = await openAssistant(page);
  expect(assistantFaqs).toHaveLength(18);
  for (const faq of assistantFaqs) {
    await page.locator('#guided-assistant-question').selectOption(faq.id);
    await expect(panel).toContainText(faq.answer);
    await expect(panel).not.toContainText('[CONFIRMAR]');
    if (faq.pending) {
      await expect(panel.getByText('Respuesta a confirmar', { exact: true })).toBeVisible();
      await expect(panel).not.toContainText('gratis');
    }
  }
  await expect(panel.getByRole('link', { name: 'Escribir por WhatsApp' })).toHaveCount(1);
  await expect(panel.getByRole('link', { name: /Agendar reunión|reunión inicial sin costo/ }).first()).toBeVisible();
});

test('opening, selecting, reviewing and closing never post personal data', async ({ page }) => {
  const posts: unknown[] = [];
  await page.route('**/api/diagnosis', async route => {
    posts.push(route.request().postDataJSON());
    await route.fulfill({ status: 500, json: { ok: false } });
  });
  const panel = await openAssistant(page);
  await page.locator('#guided-assistant-question').selectOption('faq-16');
  await panel.getByRole('button', { name: 'Tomar una consulta breve', exact: true }).click();
  await fillBrief(page);
  await panel.getByRole('button', { name: 'Revisar consulta', exact: true }).click();
  await expect(panel.getByText('Revisa tu consulta', { exact: true })).toBeVisible();
  await expect(panel.getByText('Ana Pérez', { exact: true })).toBeVisible();
  await expect(panel.getByText('Todavía no se enviaron.', { exact: false })).toBeVisible();
  await expect(panel.getByRole('link', { name: 'Compartir mi consulta por WhatsApp' })).toHaveCount(0);
  await expect(page).not.toHaveURL(/[?&](email|whatsapp|name)=/);
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  expect(posts).toHaveLength(0);
});

test('review requires the privacy acknowledgement before an explicit send', async ({ page }) => {
  const received: { requestId: string; fields: Record<string, string>; consent: boolean }[] = [];
  await page.route('**/api/diagnosis', async route => {
    const payload = route.request().postDataJSON();
    received.push(payload);
    await route.fulfill({ status: 202, json: { ok: true, requestId: payload.requestId, delivery: 'pending' } });
  });
  const panel = await openAssistant(page);
  await panel.getByRole('button', { name: 'Tomar una consulta breve', exact: true }).click();
  await fillBrief(page);
  await panel.getByRole('button', { name: 'Revisar consulta', exact: true }).click();
  await panel.getByRole('button', { name: 'Enviar consulta a Lisi', exact: true }).click();
  await expect(panel.getByText('Confirma que leíste cómo se usarán tus datos.', { exact: true })).toBeVisible();
  expect(received).toHaveLength(0);
  await panel.getByLabel('Leí cómo se usarán mis datos.', { exact: false }).check();
  await panel.getByRole('button', { name: 'Enviar consulta a Lisi', exact: true }).click();
  await expect(panel.getByText('Recibimos tu consulta', { exact: true })).toBeVisible();
  await expect(panel.getByText('La notificación por correo está pendiente', { exact: false })).toBeVisible();
  expect(received).toHaveLength(1);
  expect(Object.keys(received[0].fields)).toHaveLength(12);
  expect(received[0].fields.location).toBe('Madrid, España');
  expect(received[0].consent).toBe(true);
  const href = await panel.getByRole('link', { name: 'Compartir mi consulta por WhatsApp' }).getAttribute('href');
  expect(new URL(href!).searchParams.get('text')).toContain('Ana Pérez');
  await expect(panel.getByRole('link', { name: 'Escribir por WhatsApp' })).toHaveCount(1);
});

test('failure keeps data and request identity and offers direct WhatsApp', async ({ page }) => {
  const received: { requestId: string; fields: Record<string, string> }[] = [];
  await page.route('**/api/diagnosis', async route => {
    const payload = route.request().postDataJSON();
    received.push(payload);
    await route.fulfill({ status: received.length === 1 ? 503 : 200, json: received.length === 1 ? { ok: false, message: 'Unavailable' } : { ok: true, requestId: payload.requestId, delivery: 'sent' } });
  });
  const panel = await openAssistant(page);
  await panel.getByRole('button', { name: 'Tomar una consulta breve', exact: true }).click();
  await fillBrief(page);
  await panel.getByRole('button', { name: 'Revisar consulta', exact: true }).click();
  await panel.getByLabel('Leí cómo se usarán mis datos.', { exact: false }).check();
  await panel.getByRole('button', { name: 'Enviar consulta a Lisi', exact: true }).click();
  await expect(panel.getByText('No pudimos enviar tu consulta', { exact: true })).toBeVisible();
  await expect(panel.getByText('Ana Pérez', { exact: true })).toBeVisible();
  await expect(panel.getByRole('link', { name: 'Escribir por WhatsApp' })).toHaveCount(2);
  await panel.getByLabel('Leí cómo se usarán mis datos.', { exact: false }).check();
  await panel.getByRole('button', { name: 'Enviar consulta a Lisi', exact: true }).click();
  await expect(panel.getByText('Recibimos tu consulta', { exact: true })).toBeVisible();
  expect(received).toHaveLength(2);
  expect(received[0].requestId).toBe(received[1].requestId);
  expect(received[1].fields.name).toBe('Ana Pérez');
});

test('invalid input is not posted and the panel fits a 320px screen', async ({ page }) => {
  let posts = 0;
  await page.route('**/api/diagnosis', async route => { posts++; await route.fulfill({ status: 500 }); });
  await page.setViewportSize({ width: 320, height: 640 });
  const panel = await openAssistant(page);
  await panel.getByRole('button', { name: 'Tomar una consulta breve', exact: true }).click();
  await panel.getByRole('button', { name: 'Revisar consulta', exact: true }).click();
  await expect(panel.getByText('Revisa los campos indicados.', { exact: false })).toBeVisible();
  expect(posts).toBe(0);
  expect(await panel.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  await page.keyboard.press('Escape');
  const launcherBox = await launcher(page).boundingBox();
  const floatingBox = await floatingWhatsApp(page).boundingBox();
  expect(launcherBox).not.toBeNull();
  expect(floatingBox).not.toBeNull();
  const overlap = launcherBox!.x < floatingBox!.x + floatingBox!.width
    && floatingBox!.x < launcherBox!.x + launcherBox!.width
    && launcherBox!.y < floatingBox!.y + floatingBox!.height
    && floatingBox!.y < launcherBox!.y + launcherBox!.height;
  expect(overlap).toBe(false);
});

test('without JavaScript there is no panel, no brief form and no personal-data GET', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(`${baseURL}/coaching`);
  await expect(launcher(page)).toBeVisible();
  await launcher(page).focus();
  await page.keyboard.press('Enter');
  await expect(dialog(page)).toHaveCount(0);
  await expect(page.locator('form.assistant-brief-form')).toHaveCount(0);
  await expect(page.locator('input[name="email"]')).toHaveCount(0);
  await expect(page).toHaveURL(/\/(coaching)?$/);
  await context.close();
});

for (const path of ['/', '/diagnostico-inicial']) {
  test(`guided assistant keeps its own launcher beside WhatsApp: ${path}`, async ({ page }) => {
    await page.goto(path);
    await expect(launcher(page)).toHaveAttribute('aria-expanded', 'false');
    await expect(floatingWhatsApp(page)).toBeVisible();
    const panel = await openAssistant(page, path);
    const booking = panel.getByRole('link', { name: 'Agendar reunión', exact: true });
    const explanation = panel.getByText('La agenda de reuniones todavía no está disponible en el sitio.', { exact: false });
    await expect(booking.or(explanation).first()).toBeVisible();
    await expect(panel.getByRole('link', { name: 'Escribir por WhatsApp', exact: true })).toBeVisible();
  });
}
