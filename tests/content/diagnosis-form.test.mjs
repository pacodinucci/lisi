import { test } from 'node:test';
import assert from 'node:assert/strict';

const fields = { name: 'Ana Pérez', organization: '', role: '', location: 'Madrid, España', email: 'ana@example.com', whatsapp: '+34 612 345 678', need: 'Coaching individual', teamSize: '', challenge: 'Comunicación', expectedResult: 'Claridad', modality: 'online', referral: 'Recomendación' };

test('same payload retries retain identity; edited requests get a new identity', async () => {
  const { identifyRequest } = await import('../../src/modules/diagnosis/form-state.ts');
  let calls = 0;
  const generate = () => `id-${++calls}`;
  const first = identifyRequest(null, fields, generate);
  assert.equal(first.requestId, 'id-1');
  assert.deepEqual(identifyRequest(first, { ...fields }, generate), first);
  const changed = identifyRequest(first, { ...fields, challenge: 'Otro desafío' }, generate);
  assert.equal(changed.requestId, 'id-2');
  assert.equal(calls, 2);
});

test('only matching durable receipt responses are accepted; email acceptance is not delivery', async () => {
  const { readReceipt } = await import('../../src/modules/diagnosis/form-state.ts');
  assert.deepEqual(readReceipt(202, { ok: true, requestId: 'id-1', delivery: 'pending' }, 'id-1'), { requestId: 'id-1', delivery: 'pending' });
  assert.deepEqual(readReceipt(200, { ok: true, requestId: 'id-1', delivery: 'sent' }, 'id-1'), { requestId: 'id-1', delivery: 'sent' });
  for (const [status, body] of [[503, { ok: true, requestId: 'id-1', delivery: 'sent' }], [200, { ok: true, requestId: 'other', delivery: 'sent' }], [200, { ok: true, requestId: 'id-1', delivery: 'delivered' }], [200, null], [400, { ok: false }]]) {
    assert.equal(readReceipt(status, body, 'id-1'), null);
  }
});

test('server-rendered form has 12 fields, POST-only action and disabled pre-hydration controls', async () => {
  const { createElement } = await import('react');
  const { renderToStaticMarkup } = await import('react-dom/server');
  const { DiagnosisForm } = await import('../../src/modules/diagnosis/diagnosis-form.tsx');
  const { diagnosisFields } = await import('../../src/modules/diagnosis/model.ts');
  const html = renderToStaticMarkup(createElement(DiagnosisForm));
  assert.match(html, /action="\/api\/diagnosis"/);
  assert.match(html, /method="post"/);
  assert.match(html, /<fieldset disabled=""/);
  assert.equal(diagnosisFields.length, 12);
  for (const field of diagnosisFields.filter(field => field.name !== 'whatsapp')) {
    assert.ok(html.includes(`name="${field.name}"`), field.name);
  }
  assert.match(html, /name="whatsappNumber"/);
  assert.match(html, /name="callingCountry"/);
  assert.match(html, /name="consent"/);
  assert.match(html, /Resend/);
  assert.match(html, /Solicitar reunión inicial/);
  assert.match(html, /<p>Activa JavaScript para enviar el formulario de forma segura, o escribe a Lisi por WhatsApp\.<\/p>/);
  assert.doesNotMatch(html, /Compartir solicitud por WhatsApp/);
});

test('WhatsApp summary includes every question and value without automatically sending', async () => {
  const { diagnosisWhatsAppHref } = await import('../../src/modules/diagnosis/whatsapp-summary.ts');
  const url = new URL(diagnosisWhatsAppHref(fields));
  assert.equal(url.origin, 'https://wa.me');
  assert.equal(url.pathname, '/5491130745282');
  const text = url.searchParams.get('text');
  assert.match(text, /solicitud de reunión inicial sin costo/);
  for (const value of Object.values(fields).filter(Boolean)) assert.ok(text.includes(value), value);
  assert.match(text, /Empresa u organización: No indicado/);
  assert.match(text, /¿Cómo conociste a Lisi & Co\?: Recomendación/);
});
