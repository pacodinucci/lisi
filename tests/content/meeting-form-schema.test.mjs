import { test } from 'node:test';
import assert from 'node:assert/strict';
import { meetingFormSchema, emptyMeetingForm } from '../../src/modules/diagnosis/meeting-form-schema.ts';
import { diagnosisSchema } from '../../src/modules/diagnosis/model.ts';

const valid = () => ({ ...emptyMeetingForm(), name: ' Ana Pérez ', location: 'Madrid, España', need: 'Coaching individual', callingCountry: 'ES', whatsappNumber: '612 345 678', consent: true });

test('split WhatsApp becomes the existing twelve-field API payload using the shared schema', () => {
  const result = meetingFormSchema.safeParse(valid());
  assert.equal(result.success, true);
  assert.equal(result.data.fields.whatsapp, '+34612345678');
  assert.equal(result.data.fields.name, 'Ana Pérez');
  assert.equal(result.data.fields.email, '');
  assert.equal(Object.keys(result.data.fields).length, 12);
  assert.deepEqual(diagnosisSchema.parse(result.data.fields), result.data.fields);
  assert.equal(result.data.consent, true);
  assert.equal(result.data.website, '');
  const argentina = meetingFormSchema.parse({ ...valid(), callingCountry: 'AR', whatsappNumber: '9 (11) 1234-5678' });
  assert.equal(argentina.fields.whatsapp, '+5491112345678');
  const other = meetingFormSchema.parse({ ...valid(), callingCountry: 'other', customCallingCode: '+44', whatsappNumber: '7700 900123' });
  assert.equal(other.fields.whatsapp, '+447700900123');
});

test('split controls report errors for missing countries, bad numbers, email and consent together', () => {
  for (const [changes, key] of [
    [{ callingCountry: '' }, 'callingCountry'],
    [{ callingCountry: 'ZZ' }, 'callingCountry'],
    [{ callingCountry: 'other', customCallingCode: '+012' }, 'customCallingCode'],
    [{ callingCountry: 'other', customCallingCode: '' }, 'customCallingCode'],
    [{ whatsappNumber: '' }, 'whatsappNumber'],
    [{ whatsappNumber: '0612345678' }, 'whatsappNumber'],
    [{ whatsappNumber: '+34 612345678' }, 'whatsappNumber'],
    [{ whatsappNumber: '1234567890123456' }, 'whatsappNumber'],
    [{ whatsappNumber: 'call me' }, 'whatsappNumber'],
    [{ email: 'bad' }, 'email'],
    [{ consent: false }, 'consent'],
  ]) {
    const result = meetingFormSchema.safeParse({ ...valid(), ...changes });
    assert.equal(result.success, false, key);
    assert.ok(result.error.issues.some(issue => issue.path[0] === key), key);
  }
  const empty = meetingFormSchema.safeParse(emptyMeetingForm());
  assert.equal(empty.success, false);
  for (const field of ['name', 'location', 'need', 'consent', 'callingCountry', 'whatsappNumber']) assert.ok(empty.error.issues.some(issue => issue.path[0] === field), field);
});
