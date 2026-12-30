import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateDiagnosis } from '../../src/modules/diagnosis/model.ts';

const valid = { name: 'Ana Pérez', location: 'Madrid, España', need: 'Coaching individual', whatsapp: '+34 612 345 678', email: '' };

test('P2 requires international WhatsApp even when email exists and leaves email optional', () => {
  assert.equal(validateDiagnosis(valid).ok, true);
  for (const whatsapp of ['', '612345678', '+012345678', '+1234567890123456']) {
    const result = validateDiagnosis({ ...valid, whatsapp, email: 'ana@example.com' });
    assert.equal(result.ok, false, whatsapp);
    assert.ok(result.errors.whatsapp);
    assert.equal(result.errors.email, undefined);
  }
  const invalidEmail = validateDiagnosis({ ...valid, email: 'bad' });
  assert.equal(invalidEmail.ok, false);
  assert.ok(invalidEmail.errors.email);
});

test('P2 renders three semantic sections, split WhatsApp and accessible errors without booking', async () => {
  const { createElement } = await import('react');
  const { renderToStaticMarkup } = await import('react-dom/server');
  const { DiagnosisForm } = await import('../../src/modules/diagnosis/diagnosis-form.tsx');
  const html = renderToStaticMarkup(createElement(DiagnosisForm));
  for (const title of ['Tus datos', 'Qué necesitas', 'Privacidad y envío']) assert.match(html, new RegExp(`<legend[^>]*>${title}</legend>`));
  assert.match(html, /name="callingCountry"/);
  assert.match(html, /name="whatsappNumber"/);
  assert.doesNotMatch(html, /<iframe|Elige un horario|al menos un medio de contacto/);
});
