import { expect, test } from '@playwright/test';

const pages = [
  ['/coaching', 'Coaching con mirada de psicóloga organizacional'],
  ['/talleres', 'Talleres de habilidades blandas para equipos y líderes'],
  ['/eventos', 'Jornadas de integración diseñadas a medida'],
  ['/transicion-de-carrera', 'Transición de carrera'],
  ['/sobre-mi', 'Sobre Lisi González'],
  ['/contacto', 'Hablemos de tu próximo paso'],
] as const;

for (const [path, title] of pages) {
  test(`direct access and reload: ${path}`, async ({ page }) => {
    await page.goto(path);
    await page.reload();
    await expect(page.getByRole('heading', { level: 1, name: title, exact: true })).toBeVisible();
    await expect(page.getByText('Psicología organizacional + creatividad + resultados.', { exact: true })).toBeVisible();
    await expect(page.getByRole('main').getByRole('link', { name: /Escribir por mail|Contactar a Lisi/ }).first()).toBeVisible();
    await expect(page.getByRole('main')).not.toContainText('[CONFIRMAR]');
  });
}

test('home prioritizes coaching and workshops and retains legacy anchors', async ({ page }) => {
  await page.goto('/');
  const offers = page.locator('#servicios .service-row h3');
  await expect(offers.nth(0)).toHaveText('Coaching');
  await expect(offers.nth(1)).toHaveText('Talleres');
  expect(await page.locator('#servicios').evaluate(el => !!(el.compareDocumentPosition(document.querySelector('#sobre-lisi')!) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
  for (const id of ['inicio', 'sobre-lisi', 'servicios', 'experiencias', 'contacto']) {
    await expect(page.locator(`#${id}`)).toHaveCount(1);
  }
  await expect(page.locator('.hero-visual')).toBeVisible();
  await expect(page.getByText('Psicología organizacional + creatividad + resultados.', { exact: true })).toBeVisible();
});

test('floating WhatsApp matches the Koru icon-only style', async ({ page }) => {
  await page.goto('/coaching');
  const link = page.getByRole('link', { name: 'Escribir a Lisi por WhatsApp', exact: true });
  await expect(link).toBeVisible();
  await expect(page.getByRole('button', { name: 'Abrir el asistente de Lisi & Co', exact: true })).toHaveCount(0);
  await expect(link).toHaveText('');
  await expect(link).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(link).toHaveCSS('width', '56px');
  await expect(link).toHaveCSS('height', '56px');
  await expect(link).toHaveCSS('right', '24px');
  await expect(link).toHaveCSS('bottom', '24px');
  await expect(link).toHaveCSS('border-top-width', '0px');
  await expect(link.locator('svg')).toHaveAttribute('viewBox', '0 0 32 32');
  await expect(link).toHaveAttribute('href', /wa\.me\/5491130745282\?text=/);
  await link.hover();
  await expect(link).toHaveCSS('background-color', 'rgb(37, 211, 102)');
  await page.mouse.move(0, 0);
  await link.focus();
  await expect(link).toBeFocused();
  await expect(link).toHaveCSS('background-color', 'rgb(37, 211, 102)');
  await expect(link).toHaveCSS('outline-style', 'solid');
  await page.setViewportSize({ width: 375, height: 812 });
  await expect(link).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
});

test('workshops link to events', async ({ page }) => {
  await page.goto('/talleres');
  await page.getByRole('link', { name: '¿Buscas una jornada de integración? Mira Eventos.' }).click();
  await expect(page).toHaveURL(/\/eventos$/);
});

test('mobile menu supports keyboard navigation and closes on selection', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/coaching');
  const toggle = page.getByRole('button', { name: 'Abrir menú' });
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  const nav = page.getByRole('navigation', { name: 'Navegación principal' });
  await expect(nav.getByRole('link').nth(0)).toHaveText('Coaching');
  await expect(nav.getByRole('link').nth(1)).toHaveText('Talleres');
  await nav.getByRole('link', { name: 'Talleres', exact: true }).click();
  await expect(page).toHaveURL(/\/talleres$/);
  await expect(page.getByRole('button', { name: 'Abrir menú' })).toHaveAttribute('aria-expanded', 'false');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
});
