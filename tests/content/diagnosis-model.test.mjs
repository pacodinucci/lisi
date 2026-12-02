import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  diagnosisFields,
  needOptions,
  modalityOptions,
  validateDiagnosis,
  emptyDiagnosisData,
  isValidEmail,
  isValidWhatsapp,
} from '../../src/modules/diagnosis/model.ts';

const fieldNames = ['name', 'organization', 'role', 'location', 'email', 'whatsapp', 'need', 'teamSize', 'challenge', 'expectedResult', 'modality', 'referral'];
const labels = {
  name: 'Nombre y apellido',
  organization: 'Empresa u organización',
  role: 'Cargo',
  location: 'País y ciudad',
  email: 'Mail',
  whatsapp: 'WhatsApp',
  need: '¿Qué necesitas?',
  teamSize: 'Tamaño del equipo (si aplica)',
  challenge: '¿Cuál es el desafío a abordar?',
  expectedResult: '¿Qué resultado se espera lograr?',
  modality: 'Modalidad',
  referral: '¿Cómo conociste a Lisi & Co?',
};

function completeFields(overrides = {}) {
  return {
    name: 'Ana Pérez',
    organization: 'Organización de prueba',
    role: 'Directora',
    location: 'Montevideo, Uruguay',
    email: 'visitor@example.com',
    whatsapp: '+54 9 11 3074-5282',
    need: 'Coaching individual',
    teamSize: '8',
    challenge: 'El equipo perdió el rumbo después de la reorganización.',
    expectedResult: 'Alinear prioridades y acordar un plan de tres meses.',
    modality: 'online',
    referral: 'Instagram',
    ...overrides,
  };
}

function expectInvalid(input) {
  const result = validateDiagnosis(input);
  assert.equal(result.ok, false);
  assert.deepEqual(Object.keys(result).sort(), ['errors', 'ok']);
  assert.ok(result.errors && typeof result.errors === 'object');
  return result.errors;
}

function expectValid(input) {
  const result = validateDiagnosis(input);
  assert.equal(result.ok, true);
  assert.deepEqual(Object.keys(result), ['ok', 'data']);
  assert.deepEqual(Object.keys(result.data), fieldNames);
  for (const name of fieldNames) assert.equal(typeof result.data[name], 'string', name);
  return result.data;
}

test('diagnosis model exposes the twelve ordered S1 descriptors', () => {
  assert.deepEqual(diagnosisFields.map(field => field.name), fieldNames);
  assert.deepEqual(diagnosisFields.map(field => field.label), fieldNames.map(name => labels[name]));
  for (const field of diagnosisFields) {
    assert.ok(['text', 'email', 'tel', 'textarea', 'select'].includes(field.type), field.name);
    assert.ok(Number.isInteger(field.maxLength) && field.maxLength > 0, field.name);
    assert.equal(typeof field.label, 'string');
  }
  assert.deepEqual(diagnosisFields.filter(field => field.required).map(field => field.name), ['name', 'location', 'need']);
  assert.equal(diagnosisFields.find(field => field.name === 'email').type, 'email');
  assert.equal(diagnosisFields.find(field => field.name === 'whatsapp').type, 'tel');
  assert.equal(diagnosisFields.find(field => field.name === 'challenge').type, 'textarea');
  assert.equal(diagnosisFields.find(field => field.name === 'expectedResult').type, 'textarea');
  assert.deepEqual(needOptions, ['Coaching individual', 'Coaching grupal', 'Taller', 'Evento de integración', 'Transición de carrera', 'Todavía no lo sé']);
  assert.deepEqual(modalityOptions, ['presencial', 'online', 'indistinto']);
  assert.deepEqual(diagnosisFields.find(field => field.name === 'need').options, needOptions);
  assert.deepEqual(diagnosisFields.find(field => field.name === 'modality').options, modalityOptions);
  assert.equal(diagnosisFields.find(field => field.name === 'modality').required, false);
});

test('emptyDiagnosisData returns every field as an empty string', () => {
  const empty = emptyDiagnosisData();
  assert.deepEqual(Object.keys(empty), fieldNames);
  for (const name of fieldNames) assert.equal(empty[name], '', name);
  assert.notEqual(emptyDiagnosisData(), empty);
});

test('a complete diagnosis normalizes whitespace, catalog values and WhatsApp numbers', () => {
  const data = expectValid({
    ...completeFields(),
    name: '  Ana   Pérez ',
    location: ' Montevideo,\n Uruguay ',
    email: '  Visitor@Example.COM ',
    need: 'coaching   individual',
    modality: ' ONline ',
  });
  assert.equal(data.name, 'Ana Pérez');
  assert.equal(data.location, 'Montevideo, Uruguay');
  assert.equal(data.email, 'visitor@example.com');
  assert.equal(data.need, 'Coaching individual');
  assert.equal(data.modality, 'online');
  assert.equal(data.whatsapp, '+5491130745282');
  assert.deepEqual(validateDiagnosis(data), { ok: true, data });
});

test('individuals may omit organization, role, team size and open answers', () => {
  const data = expectValid({
    name: 'Ana Pérez',
    location: 'Ciudad de México',
    whatsapp: '5215512345678',
    need: 'Todavía no lo sé',
    modality: '',
  });
  for (const name of ['organization', 'role', 'teamSize', 'challenge', 'expectedResult', 'referral']) assert.equal(data[name], '', name);
  assert.equal(data.need, 'Todavía no lo sé');
  assert.equal(data.modality, '');
});

test('name, location and need are required and no other field is required', () => {
  assert.deepEqual(Object.keys(expectInvalid({})).sort(), ['email', 'location', 'name', 'need', 'whatsapp']);
  const errors = expectInvalid({ ...completeFields(), name: '   ', location: '', need: '' });
  assert.equal(errors.name, 'Este campo es obligatorio.');
  assert.equal(errors.location, 'Este campo es obligatorio.');
  assert.equal(errors.need, 'Elegí una opción.');
  assert.equal(errors.email, undefined);
});

test('at least one contact channel is required and malformed channels are rejected', () => {
  const noChannel = expectInvalid(completeFields({ email: '', whatsapp: '' }));
  assert.equal(noChannel.email, 'Ingresá un mail o un WhatsApp para que Lisi pueda responderte.');
  assert.equal(noChannel.whatsapp, 'Ingresá un mail o un WhatsApp para que Lisi pueda responderte.');

  const badEmail = expectInvalid(completeFields({ email: 'visitor@' }));
  assert.ok(badEmail.email);
  assert.equal(badEmail.whatsapp, undefined);

  const badWhatsapp = expectInvalid(completeFields({ whatsapp: 'llamame' }));
  assert.ok(badWhatsapp.whatsapp);

  assert.equal(expectValid(completeFields({ email: '', whatsapp: '+34 600 123 456' })).email, '');
  assert.equal(expectValid(completeFields({ email: 'visitor@example.com', whatsapp: '' })).whatsapp, '');
});

test('international WhatsApp numbers are accepted and short or empty ones are not', () => {
  for (const [input, expected] of [
    ['+54 9 11 3074-5282', '+5491130745282'],
    ['+1 (415) 555-2671', '+14155552671'],
    ['5215512345678', '5215512345678'],
    ['+34.600.123.456', '+34600123456'],
  ]) {
    assert.equal(expectValid(completeFields({ whatsapp: input })).whatsapp, expected);
  }
  for (const input of ['12345', '+', '+0 0 0', 'a1234567', '1234567890123456']) {
    assert.ok(expectInvalid(completeFields({ whatsapp: input })).whatsapp, input);
  }
  assert.equal(isValidWhatsapp('+54 9 11 3074-5282'), true);
  assert.equal(isValidWhatsapp('12345'), false);
  assert.equal(isValidEmail(' Visitor@Example.com '), true);
  assert.equal(isValidEmail('visitor.example.com'), false);
});

test('maxLength bounds are inclusive and larger values are rejected', () => {
  const fields = Object.fromEntries(diagnosisFields.map(field => [field.name, field]));
  for (const name of fieldNames) {
    if (name === 'need' || name === 'modality' || name === 'whatsapp') continue;
    const limit = fields[name].maxLength;
    const filler = name === 'email' ? 'a' : 'a';
    const value = name === 'email' ? `${'a'.repeat(limit - 12)}@example.com` : filler.repeat(limit);
    assert.equal(value.length, limit, name);
    assert.equal(expectValid(completeFields({ [name]: value }))[name].length, limit, name);
    const tooLong = name === 'email' ? `${'a'.repeat(limit - 11)}@example.com` : filler.repeat(limit + 1);
    assert.ok(expectInvalid(completeFields({ [name]: tooLong }))[name], name);
  }
  assert.ok(expectInvalid(completeFields({ whatsapp: `+${'1'.repeat(33)}` })).whatsapp);
});

test('need and modality only accept the approved catalog values', () => {
  assert.ok(expectInvalid(completeFields({ need: 'Mentoría' })).need);
  assert.equal(expectValid(completeFields({ need: 'TALLER' })).need, 'Taller');
  assert.equal(expectValid(completeFields({ need: ' evento de   integración ' })).need, 'Evento de integración');
  assert.ok(expectInvalid(completeFields({ modality: 'híbrido' })).modality);
  assert.equal(expectValid(completeFields({ modality: 'presencial' })).modality, 'presencial');
});

test('invalid structures fail closed without echoing visitor values', () => {
  assert.ok(expectInvalid(undefined).form);
  assert.ok(expectInvalid(null).form);
  assert.ok(expectInvalid([]).form);
  assert.ok(expectInvalid('Ana Pérez <visitor@example.com>').form);
  const errors = expectInvalid({ ...completeFields(), name: 42, email: { value: 'visitor@example.com' } });
  assert.ok(errors.name);
  assert.ok(errors.email);
  for (const message of Object.values(errors)) {
    assert.equal(message.includes('Ana Pérez'), false);
    assert.equal(message.includes('visitor@example.com'), false);
  }
});

test('unknown keys are ignored and the input object is never mutated', () => {
  const input = { ...completeFields(), admin: true, delivery: 'sent', extra: 'x' };
  const snapshot = structuredClone(input);
  const data = expectValid(input);
  assert.deepEqual(input, snapshot);
  assert.equal(Object.hasOwn(data, 'admin'), false);
  assert.equal(Object.hasOwn(data, 'delivery'), false);
  assert.equal(Object.hasOwn(data, 'extra'), false);
  assert.notEqual(data, input);
});
