import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const messages = {
  inicio: 'Hola Lisi, quisiera conocer más sobre tus servicios.',
  coaching: 'Hola Lisi, me interesa el coaching. Quisiera agendar una reunión inicial sin costo.',
  talleres: 'Hola Lisi, me interesa un taller para mi equipo.',
  eventos: 'Hola Lisi, me interesa una jornada de integración para mi equipo.',
  'transicion-de-carrera': 'Hola Lisi, me interesa el proceso de transición de carrera.',
  'sobre-mi': 'Hola Lisi, quisiera conocer más sobre tus servicios.',
  contacto: 'Hola Lisi, quisiera conocer más sobre tus servicios.',
};

test('WhatsApp uses the correct number and exact encoded message for each public page', async () => {
  const { whatsappHref } = await import('../../src/modules/commercial/contact-links.ts');
  for (const [context, message] of Object.entries(messages)) {
    const href = whatsappHref(context);
    const url = new URL(href);
    assert.equal(url.origin, 'https://wa.me');
    assert.equal(url.pathname, '/5491130745282');
    assert.deepEqual([...url.searchParams], [['text', message]]);
    assert.ok(!href.includes(' '));
  }
  assert.equal(whatsappHref('unknown'), whatsappHref('inicio'));
  assert.equal(whatsappHref('constructor'), whatsappHref('inicio'));
});

test('booking is absent until a real HTTPS Google booking URL is configured', async () => {
  const { googleBookingHref } = await import('../../src/modules/commercial/contact-links.ts');
  for (const value of [undefined, '', '  ', 'javascript:alert(1)', 'http://calendar.google.com/calendar/appointments/schedules/abc', 'https://example.com', 'https://calendar.google.com.evil.test/calendar/appointments/schedules/abc', 'https://user:pass@calendar.app.google/abc', 'https://calendar.google.com/', 'https://calendar.app.google/']) {
    assert.equal(googleBookingHref(value), null, String(value));
  }
  for (const url of ['https://calendar.google.com/calendar/appointments/schedules/example', 'https://calendar.app.google/example']) {
    assert.equal(googleBookingHref(url), url);
  }
});

test('legacy header keeps email while commercial header and dedicated pages expose contextual WhatsApp', async () => {
  const { SiteHeader } = await import('../../src/components/site-header.tsx');
  const { CommercialPage } = await import('../../src/modules/commercial/commercial-page.tsx');
  const { whatsappHref } = await import('../../src/modules/commercial/contact-links.ts');
  const legacy = renderToStaticMarkup(createElement(SiteHeader));
  assert.match(legacy, /href="mailto:lisigonzalez59@gmail.com"/);
  assert.match(legacy, /href="#servicios"/);
  assert.doesNotMatch(legacy, /wa\.me/);
  for (const context of Object.keys(messages).filter(key => key !== 'inicio')) {
    const html = renderToStaticMarkup(createElement(CommercialPage, { slug: context }));
    assert.ok(html.includes(whatsappHref(context)));
    assert.match(html, /class="floating-whatsapp"/);
    assert.match(html, /href="mailto:lisigonzalez59@gmail.com"/);
    assert.match(html, /href="tel:\+5491130745282"/);
  }
});

test('contact actions render contextual WhatsApp and only configured booking without claiming delivery', async () => {
  const { ContactActions, FloatingWhatsApp } = await import('../../src/modules/commercial/contact-actions.tsx');
  const absent = renderToStaticMarkup(createElement(ContactActions, { context: 'coaching', bookingUrl: '' }));
  assert.match(absent, /Escribir por WhatsApp/);
  assert.match(absent, /https:\/\/wa.me\/5491130745282\?text=/);
  assert.doesNotMatch(absent, /href="https:\/\/calendar|enviado|reservado/i);
  const url = 'https://calendar.app.google/example';
  const configured = renderToStaticMarkup(createElement(ContactActions, { context: 'talleres', bookingUrl: url }));
  assert.match(configured, /Agendar reunión/);
  assert.match(configured, /href="https:\/\/calendar.app.google\/example"/);
  const floating = renderToStaticMarkup(createElement(FloatingWhatsApp, { context: 'eventos' }));
  assert.match(floating, /aria-label="Escribir a Lisi por WhatsApp"/);
  assert.match(floating, /integraci%C3%B3n/);
  const floatingLink = floating.match(/<a class="floating-whatsapp"[^>]*>(.*?)<\/a>/s)?.[1];
  assert.ok(floatingLink);
  assert.match(floatingLink, /<svg[^>]*data-icon="whatsapp"/);
  assert.match(floatingLink, /viewBox="0 0 32 32"/);
  assert.match(floatingLink, /M16\.02 3C8\.84 3 3 8\.84 3 16\.02/);
  assert.equal(floatingLink.replace(/<[^>]*>/g, ''), '');
  assert.match(floating, /target="_blank" rel="noopener noreferrer"/);
});
