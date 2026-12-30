import { expect, test } from '@playwright/test';

for (const width of [1440, 390]) {
  test(`coaching has spacious FAQs and a differentiated responsive layout (${width}px)`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 950 });
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('/coaching');
    const faq = page.getByRole('region', { name: 'Preguntas frecuentes', exact: true });
    const cards = faq.locator('.commercial-faq-item');
    await expect(cards).toHaveCount(5);
    const container = await faq.evaluate(el => {
      const box = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      const title = el.querySelector('h2')!.getBoundingClientRect();
      return { left: box.left, right: box.right, bottom: box.bottom, titleBottom: title.bottom, padding: parseFloat(style.paddingLeft), border: parseFloat(style.borderTopWidth), radius: parseFloat(style.borderTopLeftRadius) };
    });
    expect(container.border).toBe(0);
    expect(container.radius).toBe(0);
    expect(container.padding).toBe(0);
    const metrics = await cards.evaluateAll(items => items.map(item => {
      const box = item.getBoundingClientRect();
      const heading = getComputedStyle(item.querySelector('h3')!);
      const style = getComputedStyle(item);
      return { top: box.top, bottom: box.bottom, left: box.left, right: box.right, headingSize: parseFloat(heading.fontSize), headingWeight: Number(heading.fontWeight), padding: parseFloat(getComputedStyle(item.querySelector('summary')!).paddingTop), radius: parseFloat(style.borderTopLeftRadius), border: parseFloat(style.borderTopWidth) };
    }));
    for (let index = 0; index < metrics.length; index++) {
      expect(metrics[index].top).toBeGreaterThan(container.titleBottom);
      expect(metrics[index].left - container.left).toBeCloseTo(0, 0);
      expect(container.right - metrics[index].right).toBeCloseTo(0, 0);
      expect(metrics[index].bottom).toBeLessThan(container.bottom);
      expect(metrics[index].radius).toBe(0);
      expect(metrics[index].border).toBeGreaterThanOrEqual(1);
      expect(metrics[index].headingSize).toBeGreaterThanOrEqual(20);
      expect(metrics[index].headingWeight).toBeGreaterThanOrEqual(600);
      expect(metrics[index].padding).toBeGreaterThanOrEqual(24);
      if (index) expect(metrics[index].top - metrics[index - 1].bottom).toBeCloseTo(0, 0);
      expect(metrics[index].left).toBeGreaterThanOrEqual(16);
      expect(metrics[index].right).toBeLessThanOrEqual(width - 16);
    }
    const section = (name: string) => page.locator('.commercial-sections > section').filter({ has: page.getByRole('heading', { level: 2, name, exact: true }) });
    const intro = await section('Por qué es distinto').boundingBox();
    const modalities = await section('Modalidades').boundingBox();
    expect(intro).not.toBeNull();
    expect(modalities).not.toBeNull();
    if (width > 760) {
      expect(Math.abs(intro!.y - modalities!.y)).toBeLessThan(2);
      expect(modalities!.x).toBeGreaterThan(intro!.x + intro!.width);
    } else {
      expect(modalities!.y).toBeGreaterThanOrEqual(intro!.y + intro!.height);
    }
    const process = section('Cómo es un proceso');
    const processStyle = await process.evaluate(el => ({ background: getComputedStyle(el).backgroundColor, color: getComputedStyle(el).color }));
    expect(processStyle.background).not.toBe('rgba(0, 0, 0, 0)');
    expect(processStyle.color).toBe('rgb(255, 255, 255)');
    await expect(process.getByRole('listitem')).toHaveCount(5);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    expect(errors).toEqual([]);
    await page.screenshot({ path: testInfo.outputPath(`coaching-${width}.png`), fullPage: true });
    // The scoped design must not leak when navigating to another shared-template page.
    await page.goto('/eventos');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Jornadas de integración diseñadas a medida');
    const workshop = page.locator('.commercial-sections > section').first();
    await expect(workshop).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(workshop).toHaveCSS('padding-top', '0px');
    await expect(page.locator('.commercial-faq')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    expect(errors).toEqual([]);
  });
}
