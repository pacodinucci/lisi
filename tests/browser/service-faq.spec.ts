import { expect, test } from '@playwright/test';

for (const slug of ['coaching', 'talleres']) {
  for (const width of [1440, 390]) {
    test(`${slug} uses straight separated FAQ rows with keyboard disclosure (${width}px)`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width, height: 950 });
      await page.goto(`/${slug}`);
      const faq = page.getByRole('region', { name: 'Preguntas frecuentes', exact: true });
      const rows = faq.locator('details.commercial-faq-item');
      const count = slug === 'coaching' ? 5 : 3;
      await expect(rows).toHaveCount(count);
      await expect(faq).toHaveCSS('border-radius', '0px');
      await expect(faq).toHaveCSS('border-top-width', '0px');
      for (const row of await rows.all()) {
        await expect(row).toHaveCSS('border-radius', '0px');
        await expect(row).toHaveCSS('border-left-width', '0px');
        await expect(row).toHaveCSS('border-top-width', '1px');
        const trigger = row.locator('summary');
        await trigger.scrollIntoViewIfNeeded();
        await expect(trigger).toBeVisible();
        await expect(row.locator('p')).toBeHidden();
        expect(await trigger.locator('.commercial-faq-icon').evaluate(el => getComputedStyle(el, '::before').content)).toBe('"+"');
        const size = await trigger.boundingBox();
        expect(size!.height).toBeGreaterThanOrEqual(48);
        await trigger.focus();
        await page.keyboard.press('Enter');
        await expect(row).toHaveAttribute('open', '');
        await expect(row.locator('p')).toBeVisible();
        expect(await trigger.locator('.commercial-faq-icon').evaluate(el => getComputedStyle(el, '::before').content)).toBe('"−"');
        await page.keyboard.press('Space');
        await expect(row).not.toHaveAttribute('open', '');
        await expect(row.locator('p')).toBeHidden();
        await trigger.click();
        await expect(row.locator('p')).toBeVisible();
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      await faq.screenshot({ path: testInfo.outputPath(`${slug}-faq-${width}.png`) });
      const href = await page.getByRole('region', { name: 'Contacto', exact: true }).getByRole('link', { name: 'Agendar reunión inicial sin costo', exact: true }).getAttribute('href');
      expect(href).toBe('/reunion-inicial');
    });
  }
}
