import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const render = element => renderToStaticMarkup(element);
const escapeHtml = value => value
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#x27;');
const noop = () => {};
const sourceOf = name => readFile(new URL(`../../src/modules/assistant/${name}`, import.meta.url), 'utf8');

test('closed assistant renders one accessible launcher and no panel, form or PII field', async () => {
  const { GuidedAssistant } = await import('../../src/modules/assistant/guided-assistant.tsx');
  const html = render(createElement(GuidedAssistant, { context: 'coaching', bookingUrl: '' }));

  assert.equal((html.match(/guided-assistant-launcher/g) ?? []).length, 1);
  assert.match(html, /<button[^>]*aria-label="Abrir el asistente de Lisi &amp; Co"/);
  assert.match(html, /aria-expanded="false"/);
  assert.doesNotMatch(html, /guided-assistant-body|guided-assistant-panel|assistant-brief-form/);
  assert.doesNotMatch(html, /name="email"|name="whatsapp"|name="country"/);
  assert.doesNotMatch(html, /inteligencia artificial|\bIA\b|escribiendo|gratis|\[CONFIRMAR\]|a completar|lo completo en breve/i);
});

test('all 18 prepared questions are listed and answerable from the selector', async () => {
  const { assistantFaqs } = await import('../../src/modules/assistant/content.ts');
  const { GuidedAssistantPanel } = await import('../../src/modules/assistant/guided-assistant.tsx');

  assert.equal(assistantFaqs.length, 18);
  assert.deepEqual(assistantFaqs.map(faq => faq.id), Array.from({ length: 18 }, (_, index) => `faq-${index + 1}`));

  const selector = render(createElement(GuidedAssistantPanel, { context: 'inicio', onFaqChange: noop }));
  assert.equal((selector.match(/<option/g) ?? []).length, 19, 'placeholder plus the 18 prepared questions');
  for (const faq of assistantFaqs) {
    assert.ok(selector.includes(escapeHtml(faq.question)), `${faq.id} question is navigable`);
    const html = render(createElement(GuidedAssistantPanel, { context: 'inicio', faqId: faq.id, onFaqChange: noop }));
    assert.ok(html.includes(escapeHtml(faq.answer)), `${faq.id} answer is rendered`);
    assert.doesNotMatch(html, /\[CONFIRMAR\]|a completar|lo completo en breve|próximamente/i, faq.id);
  }
});

test('unknown identifiers fall back safely to the WhatsApp answer', async () => {
  const { fallbackAnswer, getAssistantAnswer } = await import('../../src/modules/assistant/content.ts');
  const { GuidedAssistantPanel } = await import('../../src/modules/assistant/guided-assistant.tsx');
  const { whatsappHref } = await import('../../src/modules/commercial/contact-links.ts');

  assert.equal(getAssistantAnswer('faq-99'), fallbackAnswer);
  const html = render(createElement(GuidedAssistantPanel, { context: 'talleres', faqId: 'faq-99', onFaqChange: noop }));
  assert.ok(html.includes(escapeHtml(fallbackAnswer)));
  assert.ok(html.includes(whatsappHref('talleres')));
  assert.match(html, /Otra consulta/);
});

test('pending answers stay honest and keep both WhatsApp and Google booking links', async () => {
  const { assistantFaqs } = await import('../../src/modules/assistant/content.ts');
  const { GuidedAssistantPanel } = await import('../../src/modules/assistant/guided-assistant.tsx');

  const pending = assistantFaqs.filter(faq => faq.pending);
  assert.ok(pending.length > 0, 'at least FAQ 9 and FAQ 12 defer unconfirmed details');

  for (const faq of pending) {
    const html = render(createElement(GuidedAssistantPanel, { context: 'inicio', faqId: faq.id, onFaqChange: noop, bookingUrl: 'https://calendar.app.google/abc123' }));
    assert.match(html, /todavía no confirmó este detalle/, `${faq.id} shows the pending notice`);
    assert.ok(html.includes('https://wa.me/5491130745282'), `${faq.id} keeps WhatsApp`);
    assert.ok(html.includes('https://calendar.app.google/abc123'), `${faq.id} keeps Google booking`);
    assert.doesNotMatch(html, /gratis|sin cargo|primera (reunión|sesión|consulta) (es )?(libre|gratis)/i, faq.id);
  }
});

test('every panel state keeps WhatsApp, the diagnosis link and an honest booking state', async () => {
  const { GuidedAssistantPanel } = await import('../../src/modules/assistant/guided-assistant.tsx');
  const { whatsappHref } = await import('../../src/modules/commercial/contact-links.ts');

  const withoutBooking = render(createElement(GuidedAssistantPanel, { context: 'eventos', faqId: 'faq-1', onFaqChange: noop, bookingUrl: 'https://example.com/booking' }));
  assert.ok(withoutBooking.includes(whatsappHref('eventos')));
  assert.match(withoutBooking, /La agenda de reuniones todavía no está disponible en el sitio\./);
  assert.ok(withoutBooking.includes('href="/diagnostico-inicial"'));
  assert.match(withoutBooking, /guided-assistant-footer/);
  assert.doesNotMatch(withoutBooking, /Reservar|reserva confirmada/i);

  const withBooking = render(createElement(GuidedAssistantPanel, { context: 'eventos', faqId: 'faq-1', onFaqChange: noop, bookingUrl: 'https://calendar.google.com/calendar/appointments/schedules/abc' }));
  assert.ok(withBooking.includes('https://calendar.google.com/calendar/appointments/schedules/abc'));
  assert.match(withBooking, /Agendar reunión/);
  assert.doesNotMatch(withBooking, /La agenda de reuniones todavía no está disponible en el sitio\./);
});

test('brief form is POST-only, hydration gated, ordered by the six captured fields and never sent on mount', async () => {
  const { BriefDiagnosisForm } = await import('../../src/modules/assistant/brief-diagnosis-form.tsx');
  const { briefFields } = await import('../../src/modules/assistant/capture.ts');
  const { needOptions } = await import('../../src/modules/diagnosis/model.ts');
  const html = render(createElement(BriefDiagnosisForm));

  assert.match(html, /<form[^>]*class="assistant-brief-form"/);
  assert.match(html, /action="\/api\/diagnosis"/);
  assert.match(html, /method="post"/);
  assert.match(html, /<fieldset disabled=""/);
  assert.match(html, /Activa JavaScript/);

  assert.equal(briefFields.length, 6);
  assert.deepEqual(briefFields.map(field => field.name), ['name', 'organization', 'country', 'need', 'email', 'whatsapp']);
  let previous = -1;
  for (const field of briefFields) {
    const position = html.indexOf(`name="${field.name}"`);
    assert.ok(position > previous, field.name);
    previous = position;
  }
  const need = briefFields.find(field => field.name === 'need');
  assert.deepEqual(need?.options, [...needOptions]);
  assert.equal(briefFields.find(field => field.name === 'organization')?.required, false);

  assert.match(html, /Resend/);
  assert.match(html, /puede perderse/);
  assert.match(html, /Revisar consulta/);
  assert.doesNotMatch(html, /Enviar consulta|name="consent"/);
});

test('assistant sources stay free of direct fetches, storage, analytics, transcript hacks and manual overlays', async () => {
  for (const name of ['guided-assistant.tsx', 'brief-diagnosis-form.tsx']) {
    const source = await sourceOf(name);
    assert.doesNotMatch(source, /localStorage|sessionStorage|indexedDB|document\.cookie|gtag|analytics|console\./, name);
    assert.doesNotMatch(source, /fetch\(|XMLHttpRequest|navigator\.sendBeacon/, name);
    assert.doesNotMatch(source, /scrollIntoView|ResizeObserver|MutationObserver|zIndex|z-index|method="get"|method="GET"/, name);
    assert.doesNotMatch(source, /contact-actions/, name);
    assert.doesNotMatch(source, /MessageScroller|useStickToBottom|Bubble/, name);
  }
});
