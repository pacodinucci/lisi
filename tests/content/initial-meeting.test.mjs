import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const meetingLabel = 'Agendar reunión inicial sin costo';

test('meeting route renders the existing form with new title and metadata', async () => {
  const { default: Page, metadata } = await import('../../src/app/reunion-inicial/page.tsx');
  const html = renderToStaticMarkup(createElement(Page));
  assert.equal(html.match(/<h1[^>]*>(.*?)<\/h1>/s)?.[1].replace(/<[^>]*>/g, ''), 'Reunión inicial');
  assert.match(html, /Formulario de reunión inicial/);
  assert.match(html, /action="\/api\/diagnosis"/);
  assert.match(html, /method="post"/);
  assert.match(html, /name="consent"/);
  assert.match(html, /Solicitar reunión inicial/);
  assert.doesNotMatch(html, /Solicitar diagnóstico inicial|Datos del diagnóstico inicial/);
  assert.equal(metadata.title, 'Reunión inicial sin costo | Lisi & Co');
});

test('old public route permanently redirects without changing the submission endpoint', async () => {
  const { default: Page } = await import('../../src/app/diagnostico-inicial/page.tsx');
  assert.throws(() => Page(), error => error.digest === 'NEXT_REDIRECT;replace;/reunion-inicial;308;');
});

test('shared contact actions use the meeting route and preserve WhatsApp and optional calendar', async () => {
  const { ContactActions, FloatingWhatsApp } = await import('../../src/modules/commercial/contact-actions.tsx');
  const { whatsappHref } = await import('../../src/modules/commercial/contact-links.ts');
  for (const context of ['inicio', 'coaching', 'talleres', 'contacto', 'transicion-de-carrera', 'sobre-mi']) {
    const html = renderToStaticMarkup(createElement(ContactActions, { context, bookingUrl: '' }));
    assert.ok(html.includes(`href="/reunion-inicial">${meetingLabel}</a>`), context);
    assert.ok(html.includes(whatsappHref(context)), context);
    assert.match(html, /Escribir por WhatsApp/);
    assert.doesNotMatch(html, /href="\/diagnostico-inicial"|href="https:\/\/calendar/);
  }
  const calendar = 'https://calendar.app.google/example';
  const configured = renderToStaticMarkup(createElement(ContactActions, { bookingUrl: calendar }));
  assert.ok(configured.includes(`href="${calendar}"`));
  const floating = renderToStaticMarkup(createElement(FloatingWhatsApp));
  assert.match(floating, /aria-label="Escribir a Lisi por WhatsApp"/);
  assert.doesNotMatch(floating, /Abrir asistente/);
});

test('event primary action requests a proposal on WhatsApp until its separate form exists', async () => {
  const { ContactActions } = await import('../../src/modules/commercial/contact-actions.tsx');
  const html = renderToStaticMarkup(createElement(ContactActions, { context: 'eventos', bookingUrl: '' }));
  const primary = html.match(/<a[^>]*href="([^"]+)"[^>]*>Solicitar propuesta para mi evento<\/a>/);
  assert.ok(primary);
  const url = new URL(primary[1]);
  assert.equal(url.origin, 'https://wa.me');
  assert.equal(url.pathname, '/5491130745282');
  assert.equal(url.searchParams.get('text'), 'Hola Lisi, quisiera solicitar una propuesta para mi evento.');
  assert.match(html, /Escribir por WhatsApp/);
  assert.doesNotMatch(html, /href="\/reunion-inicial"/);
});

test('editor retains stored slot identifiers while exposing the meeting name and URL', async () => {
  const { editorAreas, pageTexts } = await import('../../src/modules/content/pages.ts');
  const area = editorAreas.find(([id]) => id === 'diagnostico-inicial');
  assert.deepEqual(area, ['diagnostico-inicial', 'Reunión inicial', '/reunion-inicial']);
  assert.equal(pageTexts['page.diagnostico-inicial.title'], 'Reunión inicial');
});
