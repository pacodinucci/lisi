import { expect, test } from '@playwright/test';

for (const width of [1440, 390]) {
  test(`coaching shows the complete process and five readable FAQs (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 950 });
    await page.goto('/coaching');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Coaching con mirada de psicóloga organizacional');
    await expect(page.getByText('Los cambios de hábitos llevan tiempo, por eso trabajo procesos con continuidad, no sesiones sueltas.', { exact: false })).toBeVisible();
    const process = page.locator('section').filter({ has: page.getByRole('heading', { level: 2, name: 'Cómo es un proceso', exact: true }) });
    const steps = process.getByRole('listitem');
    await expect(steps).toHaveCount(5);
    await expect(steps.nth(0)).toHaveText('Reunión inicial sin costo.');
    await expect(steps.nth(1)).toHaveText('Diagnóstico y plan con objetivos y metas.');
    await expect(steps.nth(2)).toHaveText('En la mayoría de los casos, mínimo 8 sesiones semanales de una hora, con agenda a consensuar. La cantidad exacta depende de cada consulta.');
    await expect(steps.nth(3)).toHaveText('Consignas de ejecución sencilla entre sesiones, para llevar lo trabajado a la práctica.');
    await expect(steps.nth(4)).toHaveText('Seguimiento de resultados y cierre.');
    const topics = page.locator('section').filter({ has: page.getByRole('heading', { level: 2, name: 'Temas frecuentes', exact: true }) });
    await expect(topics.getByRole('listitem')).toHaveText(['Liderazgo', 'Comunicación y oratoria', 'Marca personal y visibilidad', 'Toma de decisiones', 'Confianza y creencias limitantes', 'Gestión de equipos', 'Transición de carrera']);
    const profiles = page.locator('section').filter({ has: page.getByRole('heading', { level: 2, name: '¿Es para ti?', exact: true }) });
    await expect(profiles.getByRole('listitem')).toHaveCount(4);
    const faq = page.getByRole('region', { name: 'Preguntas frecuentes', exact: true });
    await faq.scrollIntoViewIfNeeded();
    await expect(faq.getByRole('heading', { level: 3 })).toHaveText(['¿Qué diferencia a este coaching de otros?', '¿Cómo es el proceso?', '¿Cuánto dura un proceso?', '¿Cuál es la diferencia entre coaching individual y grupal?', '¿El coaching es online?']);
    for (const row of await faq.locator('details').all()) await row.locator('summary').click();
    const answers = faq.locator('p');
    await expect(answers).toHaveCount(5);
    for (const answer of await answers.all()) {
      await answer.scrollIntoViewIfNeeded();
      await expect(answer).toBeVisible();
    }
    await expect(answers.nth(0)).toContainText('Soy psicóloga organizacional.');
    await expect(answers.nth(2)).toContainText('La cantidad exacta depende de cada consulta.');
    await expect(answers.nth(4)).toHaveText('Sí, puede ser online o presencial.');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    const contact = page.getByRole('region', { name: 'Contacto', exact: true });
    const meeting = contact.getByRole('link', { name: 'Agendar reunión inicial sin costo', exact: true });
    const whatsapp = contact.getByRole('link', { name: 'Escribir por WhatsApp', exact: true });
    await meeting.scrollIntoViewIfNeeded();
    await expect(meeting).toHaveAttribute('href', '/reunion-inicial');
    await expect(whatsapp).toHaveAttribute('href', /^https:\/\/wa.me\/5491130745282\?text=/);
    await expect(whatsapp).toHaveAttribute('target', '_blank');
    await expect(whatsapp).toHaveAttribute('rel', 'noopener noreferrer');
    await meeting.focus();
    await page.keyboard.press('Tab');
    await expect(whatsapp).toBeFocused();
    // Client-side navigation also loads the form's route modules in development.
    // Start the navigation wait before clicking instead of using an assertion as a load deadline.
    await Promise.all([
      page.waitForURL(/\/reunion-inicial$/, { waitUntil: 'domcontentloaded' }),
      meeting.click(),
    ]);
    await expect(page).toHaveURL(/\/reunion-inicial$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Reunión inicial', exact: true })).toBeVisible();
  });
}
