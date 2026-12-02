import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

test('public floating contact hides the assistant without changing contextual WhatsApp', async () => {
  const { FloatingWhatsApp } = await import('../../src/modules/commercial/contact-actions.tsx');
  const { whatsappHref } = await import('../../src/modules/commercial/contact-links.ts');
  const html = renderToStaticMarkup(createElement(FloatingWhatsApp, { context: 'coaching', bookingUrl: '' }));
  assert.doesNotMatch(html, /guided-assistant-launcher|Abrir el asistente|guided-assistant-panel/);
  assert.ok(html.includes(whatsappHref('coaching')));
  assert.match(html, /aria-label="Escribir a Lisi por WhatsApp"/);
  assert.match(html, /target="_blank"/);
});

test('legacy page preview does not gain a guided assistant or commercial floating contacts', async () => {
  const { SitePage } = await import('../../src/modules/content/site-page.tsx');
  const html = renderToStaticMarkup(createElement(SitePage));
  assert.doesNotMatch(html, /guided-assistant-launcher|floating-whatsapp/);
  assert.match(html, /mailto:lisigonzalez59@gmail.com/);
});
