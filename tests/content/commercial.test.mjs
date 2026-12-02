import { test } from 'node:test';
import assert from 'node:assert/strict';

test('commercial catalog prioritizes coaching and workshops with distinct destinations', async () => {
  const { commercialPages, commercialNavigation, positioning } = await import('../../src/modules/commercial/catalog.ts');
  assert.deepEqual(commercialNavigation.map(item => item.href), ['/coaching', '/talleres', '/eventos', '/transicion-de-carrera', '/sobre-mi', '/contacto']);
  assert.equal(positioning, 'Psicología organizacional + creatividad + resultados.');
  for (const item of commercialNavigation) {
    const page = commercialPages[item.href.slice(1)];
    assert.ok(page.title);
    assert.ok(page.description);
    assert.doesNotMatch(JSON.stringify(page), /\[CONFIRMAR\]|a completar|lo completo en breve/);
  }
});
