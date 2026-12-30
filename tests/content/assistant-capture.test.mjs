import { test } from 'node:test';
import assert from 'node:assert/strict';

const id = '3f2504e0-4f89-41d3-9a0c-0305e82c3301';
const input = { name: ' Ana Pérez ', organization: '', country: ' España ', need: 'Coaching individual', email: 'ANA@example.com', whatsapp: '+34 612 345 678' };

test('brief fields map country and canonical contacts into the shared 12-field meeting contract', async () => {
  const { prepareBriefDiagnosis, briefFields } = await import('../../src/modules/assistant/capture.ts');
  assert.deepEqual(briefFields.map(field => field.name), ['name','organization','country','need','email','whatsapp']);
  const prepared = prepareBriefDiagnosis(input);
  assert.equal(prepared.ok, true);
  assert.equal(prepared.data.location, 'España');
  assert.equal(prepared.data.name, 'Ana Pérez');
  assert.equal(prepared.data.email, 'ana@example.com');
  assert.equal(prepared.data.organization, '');
  assert.equal(Object.keys(prepared.data).length, 12);
  const whatsappOnly = prepareBriefDiagnosis({ ...input, email: '', whatsapp: '+34 612 345 678' });
  assert.equal(whatsappOnly.ok, true);
  assert.equal(whatsappOnly.data.whatsapp, '+34612345678');
  for (const changes of [{ name: '' }, { country: '' }, { need: 'Other' }, { email: '', whatsapp: '' }, { email: 'bad' }]) assert.equal(prepareBriefDiagnosis({ ...input, ...changes }).ok, false);
  assert.equal(briefFields.find(field => field.name === 'whatsapp').required, true);
  assert.equal(prepareBriefDiagnosis({ ...input, whatsapp: '' }).ok, false);
  const missingCountry = prepareBriefDiagnosis({ ...input, country: '' });
  assert.ok(missingCountry.errors.country);
  assert.equal(missingCountry.errors.location, undefined);
  assert.equal(prepareBriefDiagnosis(null).ok, false);
});

test('invalid answers, UUID, privacy or honeypot do not call transport', async () => {
  const { prepareBriefDiagnosis, sendBriefDiagnosis } = await import('../../src/modules/assistant/capture.ts');
  const fields = prepareBriefDiagnosis(input).data;
  let calls = 0;
  const transport = async () => { calls++; throw new Error('unexpected transport'); };
  for (const changes of [{ consent: false }, { requestId: 'bad' }, { website: 'spam' }, { fields: { ...fields, name: '' } }]) {
    const result = await sendBriefDiagnosis({ fields, requestId: id, consent: true, website: '', ...changes }, transport);
    assert.equal(result.ok, false);
  }
  assert.equal(calls, 0);
});

test('explicit send posts the existing endpoint contract with bounded transport and accepts only matching receipts', async () => {
  const { prepareBriefDiagnosis, sendBriefDiagnosis } = await import('../../src/modules/assistant/capture.ts');
  const fields = prepareBriefDiagnosis(input).data;
  for (const [status, delivery] of [[200, 'sent'], [202, 'pending']]) {
    let calls = 0;
    const result = await sendBriefDiagnosis({ fields, requestId: id, consent: true }, async (url, options) => {
      calls++;
      assert.equal(url, '/api/diagnosis');
      assert.equal(options.method, 'POST');
      assert.equal(options.headers['Content-Type'], 'application/json');
      assert.equal(options.cache, 'no-store');
      assert.ok(options.signal instanceof AbortSignal);
      assert.deepEqual(JSON.parse(options.body), { requestId: id, fields, consent: true, website: '' });
      return Response.json({ ok: true, requestId: id, delivery }, { status });
    });
    assert.deepEqual(result, { ok: true, receipt: { requestId: id, delivery } });
    assert.equal(calls, 1);
  }
});

test('errors, malformed receipts and network failures are honest and never echo server or visitor PII', async () => {
  const { prepareBriefDiagnosis, sendBriefDiagnosis } = await import('../../src/modules/assistant/capture.ts');
  const fields = prepareBriefDiagnosis(input).data;
  const request = { fields, requestId: id, consent: true };
  const cases = [
    async () => { throw new Error('ana@example.com secret'); },
    async () => new Response('not JSON', { status: 503 }),
    async () => Response.json({ ok: false, message: 'ana@example.com secret', errors: { name: 'Ana Pérez' } }, { status: 422 }),
    async () => Response.json({ ok: true, requestId: 'other', delivery: 'sent' }),
    async () => Response.json({ ok: true, requestId: id, delivery: 'delivered' }),
    async () => Response.json({ ok: false }, { status: 429 }),
    async () => Response.json({ ok: false }, { status: 503 }),
  ];
  for (const transport of cases) {
    const result = await sendBriefDiagnosis(request, transport);
    assert.equal(result.ok, false);
    assert.ok(result.message);
    assert.doesNotMatch(JSON.stringify(result), /ana@example.com|Ana Pérez|secret|entregada|enviada con éxito/);
  }
});
