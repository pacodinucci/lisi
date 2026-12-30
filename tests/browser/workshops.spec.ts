import { expect, test } from '@playwright/test';

for (const width of [1440, 390]) {
  test(`workshops shows its cycle, modalities and FAQ disclosure rows (${width}px)`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 950 });
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('/talleres');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Talleres de habilidades blandas para equipos y líderes');
    const section = (title: string) => page.locator('.commercial-sections > section').filter({ has: page.getByRole('heading', { level: 2, name: title, exact: true }) });
    const how = section('Cómo trabajo');
    const modalities = section('Modalidades');
    await expect(how).toContainText('Cada taller se diseña con el cliente según la necesidad, la cantidad de participantes y la modalidad: presencial, online o híbrido.');
    await expect(how).toContainText('Uso dinámicas participativas, incluida la pintura colaborativa, adaptadas a cada equipo.');
    await expect(modalities.getByRole('listitem')).toHaveText(['Presencial', 'Online', 'Híbrida']);
    const howBox = (await how.boundingBox())!;
    const modeBox = (await modalities.boundingBox())!;
    if (width > 760) {
      expect(Math.abs(howBox.y - modeBox.y)).toBeLessThan(2);
      expect(modeBox.x).toBeGreaterThan(howBox.x + howBox.width);
    } else expect(modeBox.y).toBeGreaterThanOrEqual(howBox.y + howBox.height);
    const cycle = section('Un ciclo de 3 talleres');
    await expect(cycle).toContainText('Recomiendo trabajar en un ciclo de 3 talleres: los cambios de hábitos llevan tiempo y requieren práctica y seguimiento para sostenerse.');
    await expect(cycle.getByRole('listitem')).toHaveText(['Taller 1: abrir la mirada y acordar el objetivo.', 'Taller 2: practicar nuevas conductas con casos reales del equipo.', 'Taller 3: consolidar los cambios y definir cómo sostenerlos.']);
    await expect(cycle).toHaveCSS('background-color', 'rgb(17, 27, 59)');
    await expect(cycle).toHaveCSS('color', 'rgb(255, 255, 255)');
    await expect(section('Temas que podemos trabajar').getByRole('listitem')).toHaveCount(6);
    const faq = page.getByRole('region', { name: 'Preguntas frecuentes', exact: true });
    await expect(faq.getByRole('heading', { level: 3 })).toHaveText(['¿Qué temas se trabajan?', '¿Los talleres son estándar?', '¿Cuánto duran, cuántas personas participan y se pueden hacer online?']);
    await expect(faq.locator('p')).toHaveCount(3);
    const panel = await faq.evaluate(el => {
      const box = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      const title = el.querySelector('h2')!.getBoundingClientRect();
      return { left: box.left, right: box.right, titleBottom: title.bottom, padding: parseFloat(style.paddingLeft), border: parseFloat(style.borderTopWidth), radius: parseFloat(style.borderTopLeftRadius) };
    });
    expect(panel.border).toBe(0);
    expect(panel.radius).toBe(0);
    expect(panel.padding).toBe(0);
    const cards = faq.locator('.commercial-faq-item');
    const boxes = await cards.evaluateAll(items => items.map(el => {
      const b = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return { top: b.top, bottom: b.bottom, left: b.left, right: b.right, radius: parseFloat(s.borderTopLeftRadius), border: parseFloat(s.borderTopWidth) };
    }));
    for (let i = 0; i < boxes.length; i++) {
      expect(boxes[i].top).toBeGreaterThan(panel.titleBottom);
      expect(boxes[i].left - panel.left).toBeCloseTo(0, 0);
      expect(panel.right - boxes[i].right).toBeCloseTo(0, 0);
      expect(boxes[i].radius).toBe(0);
      expect(boxes[i].border).toBe(1);
      if (i) expect(boxes[i].top - boxes[i - 1].bottom).toBeCloseTo(0, 0);
    }
    const faqStyle = await faq.evaluate(el => { const s = getComputedStyle(el); return [s.borderRadius, s.padding, s.backgroundColor]; });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await page.screenshot({ path: testInfo.outputPath(`workshops-${width}.png`), fullPage: true });
    const contact = page.getByRole('region', { name: 'Contacto', exact: true });
    await expect(contact.getByRole('link', { name: 'Agendar reunión inicial sin costo', exact: true })).toHaveAttribute('href', '/reunion-inicial');
    await expect(contact.getByRole('link', { name: 'Escribir por WhatsApp', exact: true })).toHaveAttribute('href', /^https:\/\/wa.me\/5491130745282\?text=/);
    await expect(page.getByRole('link', { name: '¿Buscas una jornada de integración? Mira Eventos.' })).toHaveAttribute('href', '/eventos');
    await page.goto('/coaching');
    const coachingFaq = page.getByRole('region', { name: 'Preguntas frecuentes', exact: true });
    expect(await coachingFaq.evaluate(el => { const s = getComputedStyle(el); return [s.borderRadius, s.padding, s.backgroundColor]; })).toEqual(faqStyle);
    await expect(coachingFaq.locator('.commercial-faq-item')).toHaveCount(5);
    expect(errors).toEqual([]);
  });
}
