import { expect, test } from '@playwright/test';

const contexts = [
  ['/', 'Hola Lisi, quisiera conocer más sobre tus servicios.'],
  ['/coaching', 'Hola Lisi, me interesa el coaching. Quisiera conversar sobre un diagnóstico inicial.'],
  ['/talleres', 'Hola Lisi, me interesa un taller para mi equipo.'],
  ['/eventos', 'Hola Lisi, me interesa una jornada de integración para mi equipo.'],
  ['/transicion-de-carrera', 'Hola Lisi, me interesa el proceso de transición de carrera.'],
  ['/sobre-mi', 'Hola Lisi, quisiera conocer más sobre tus servicios.'],
  ['/contacto', 'Hola Lisi, quisiera conocer más sobre tus servicios.'],
] as const;

for (const [path, message] of contexts) {
  test(`contextual WhatsApp remains available after scroll: ${path}`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(path);
    const floating = page.getByRole('link', { name: 'Escribir a Lisi por WhatsApp', exact: true });
    await expect(floating).toHaveAttribute('href', `https://wa.me/5491130745282?text=${encodeURIComponent(message)}`);
    await expect(floating).toHaveAttribute('target', '_blank');
    await expect(floating).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect(floating).toBeInViewport();
    const footerLink = page.locator('footer a').last();
    await footerLink.scrollIntoViewIfNeeded();
    const buttonBox = await floating.boundingBox();
    const footerBox = await footerLink.boundingBox();
    expect(buttonBox).not.toBeNull();
    expect(footerBox).not.toBeNull();
    expect(footerBox!.y + footerBox!.height).toBeLessThanOrEqual(buttonBox!.y);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
  });
}
