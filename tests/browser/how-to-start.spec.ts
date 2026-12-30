import { expect, test } from '@playwright/test';

for (const width of [1440, 390]) {
  test(`home explains how to start with accessible actions (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 950 });
    await page.goto('/');
    const section = page.getByRole('region', { name: 'Cómo empezar', exact: true });
    await section.scrollIntoViewIfNeeded();
    await expect(section).toHaveCount(1);
    await expect(section.getByRole('heading', { level: 2 })).toHaveText('Cómo empezar');
    const steps = section.getByRole('listitem');
    await expect(steps).toHaveCount(3);
    await expect(steps.nth(0)).toContainText('Reunión inicial — sin costo');
    await expect(steps.nth(0)).toContainText('Conocemos tu pedido y tus objetivos, online o presencial.');
    await expect(steps.nth(1)).toContainText('Diagnóstico — con costo');
    await expect(steps.nth(1)).toContainText('Relevamiento más profundo, base de la propuesta.');
    await expect(steps.nth(2)).toContainText('Propuesta y ejecución');
    await expect(steps.nth(2)).toContainText('Coaching, taller o evento a medida.');
    const order = await section.evaluate(el => ({ previous: el.previousElementSibling?.classList.contains('trust'), next: el.nextElementSibling?.classList.contains('alliance') }));
    expect(order).toEqual({ previous: true, next: true });
    const boxes = await steps.evaluateAll(items => items.map(item => { const box = item.getBoundingClientRect(); return { x: box.x, y: box.y, bottom: box.bottom }; }));
    if (width > 760) {
      expect(boxes[0].y).toBe(boxes[1].y);
      expect(boxes[1].y).toBe(boxes[2].y);
      expect(boxes[0].x).toBeLessThan(boxes[1].x);
      expect(boxes[1].x).toBeLessThan(boxes[2].x);
    } else {
      expect(boxes[0].x).toBe(boxes[1].x);
      expect(boxes[1].x).toBe(boxes[2].x);
      expect(boxes[0].bottom).toBeLessThan(boxes[1].y);
      expect(boxes[1].bottom).toBeLessThan(boxes[2].y);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    const meeting = section.getByRole('link', { name: 'Agendar reunión inicial sin costo', exact: true });
    const whatsapp = section.getByRole('link', { name: 'Escribir por WhatsApp', exact: true });
    await expect(meeting).toBeVisible();
    await expect(meeting).toHaveAttribute('href', '/reunion-inicial');
    await meeting.focus();
    await expect(meeting).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(whatsapp).toBeFocused();
    await expect(whatsapp).toHaveAttribute('href', /https:\/\/wa.me\/5491130745282\?text=/);
    await expect(whatsapp).toHaveAttribute('target', '_blank');
    await expect(whatsapp).toHaveAttribute('rel', 'noopener noreferrer');
    await meeting.click();
    await expect(page).toHaveURL(/\/reunion-inicial$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Reunión inicial', exact: true })).toBeVisible();
  });
}
