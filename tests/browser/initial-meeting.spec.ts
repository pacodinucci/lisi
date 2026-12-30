import { expect, test } from '@playwright/test';

const meetingLabel = 'Agendar reunión inicial sin costo';

test('old meeting address responds with a permanent redirect to the working form', async ({ request, page }) => {
  const response = await request.get('/diagnostico-inicial', { maxRedirects: 0 });
  expect(response.status()).toBe(308);
  expect(response.headers().location).toBe('/reunion-inicial');
  await page.goto('/diagnostico-inicial');
  await expect(page).toHaveURL(/\/reunion-inicial$/);
  await expect(page).toHaveTitle('Reunión inicial sin costo | Lisi & Co');
  await expect(page.getByRole('heading', { name: 'Reunión inicial', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Solicitar reunión inicial', exact: true })).toBeEnabled();
  await expect(page.locator('form')).toHaveAttribute('action', '/api/diagnosis');
});

for (const width of [1440, 390]) {
  test(`meeting and event actions remain usable at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ['/', '/coaching', '/talleres', '/contacto', '/transicion-de-carrera', '/sobre-mi']) {
      await page.goto(path);
      const primary = page.getByRole('link', { name: meetingLabel, exact: true }).first();
      await expect(primary).toBeVisible();
      await expect(primary).toHaveAttribute('href', '/reunion-inicial');
      await expect(page.getByRole('link', { name: 'Escribir por WhatsApp', exact: true }).first()).toBeVisible();
      const fits = await primary.evaluate(element => {
        const box = element.getBoundingClientRect();
        return box.left >= 0 && box.right <= window.innerWidth;
      });
      expect(fits, path).toBe(true);
    }
    await page.goto('/eventos');
    const proposal = page.getByRole('link', { name: 'Solicitar propuesta para mi evento', exact: true }).first();
    await expect(proposal).toBeVisible();
    const url = new URL((await proposal.getAttribute('href'))!);
    expect(url.origin).toBe('https://wa.me');
    expect(url.pathname).toBe('/5491130745282');
    expect(url.searchParams.get('text')).toBe('Hola Lisi, quisiera solicitar una propuesta para mi evento.');
    await expect(page.getByRole('link', { name: 'Escribir por WhatsApp', exact: true }).first()).toBeVisible();
  });
}
