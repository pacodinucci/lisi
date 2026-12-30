import { expect, test } from '@playwright/test';

for (const width of [1440, 390]) {
  test(`Mi obra lives within About with a WhatsApp inquiry (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 950 });
    await page.goto('/sobre-mi#mi-obra');
    const art = page.getByRole('region', { name: 'Mi obra', exact: true });
    await expect(art).toBeVisible();
    await expect(art.getByRole('heading', { name: 'Mi obra', exact: true })).toBeVisible();
    await expect(art).toContainText('La galería online se suma próximamente');
    const link = art.getByRole('link', { name: 'Consultar por mis obras', exact: true });
    await expect(link).toBeVisible();
    const url = new URL((await link.getAttribute('href'))!);
    expect(url.origin + url.pathname).toBe('https://wa.me/5491130745282');
    expect(url.searchParams.get('text')).toBe('Hola Lisi, me interesa conocer tus obras de arte.');
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    await expect(art.locator('img')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await expect(page.locator('.commercial-contact')).toBeVisible();
    await page.goto('/coaching');
    await expect(page.locator('#mi-obra')).toHaveCount(0);
  });
}
