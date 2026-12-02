import { expect, test } from '@playwright/test';

for (const width of [1836, 390]) {
  test(`home contact actions replace the old hero actions without an extra strip (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 950 });
    await page.goto('/');
    const hero = page.locator('#inicio.hero');
    const diagnosis = hero.getByRole('link', { name: 'Solicitar diagnóstico inicial', exact: true });
    const whatsapp = hero.getByRole('link', { name: 'Escribir por WhatsApp', exact: true });
    await expect(diagnosis).toBeVisible();
    await expect(diagnosis).toHaveAttribute('href', '/diagnostico-inicial');
    await expect(whatsapp).toBeVisible();
    await expect(whatsapp).toHaveAttribute('href', /https:\/\/wa.me\/5491130745282\?text=/);
    await expect(whatsapp).toHaveAttribute('target', '_blank');
    await expect(hero.getByRole('link', { name: 'Conocé mi trabajo', exact: true })).toHaveCount(0);
    await expect(hero.getByRole('link', { name: 'Sobre mí', exact: true })).toHaveCount(0);
    await expect(page.locator('.home-contact-actions')).toHaveCount(0);
    expect(await hero.evaluate(el => el.nextElementSibling?.id)).toBe('servicios');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    if (width > 760) {
      const box = await hero.boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(950);
    }
  });
}
