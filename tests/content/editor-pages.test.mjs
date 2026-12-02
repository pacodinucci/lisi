import { test } from 'node:test';
import assert from 'node:assert/strict';
import { contentSlots, defaultContent, cloneContent, validateContent, upgradeContent } from '../../src/modules/content/model.ts';
import { seed } from '../../src/modules/content/seed.ts';
import { renderToStaticMarkup } from 'react-dom/server';
import React from 'react';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { ContentProvider } = require('../../src/modules/content/render-context.tsx');
const { CommercialPage } = require('../../src/modules/commercial/commercial-page.tsx');

test('all public pages have editable fields with valid defaults', () => {
  for (const area of ['landing', 'coaching', 'talleres', 'eventos', 'transicion-de-carrera', 'sobre-mi', 'contacto', 'diagnostico-inicial', 'navbar', 'footer']) {
    assert.ok(contentSlots.some(slot => slot.area === area), area);
  }
  assert.deepEqual(validateContent(defaultContent), defaultContent);
});

test('older drafts gain page defaults without losing edits or accepting invalid old values', () => {
  const old = cloneContent(seed);
  old.texts['hero.description'] = 'Existing local text';
  const upgraded = upgradeContent(old);
  assert.equal(upgraded.texts['hero.description'], 'Existing local text');
  assert.equal(upgraded.texts['page.coaching.title'], defaultContent.texts['page.coaching.title']);
  assert.deepEqual(old.images, upgraded.images);
  const invalid = cloneContent(old);
  invalid.texts['contact.email.href'] = 'javascript:bad()';
  assert.throws(() => upgradeContent(invalid));
  assert.equal(old.texts['contact.email.href'], seed.texts['contact.email.href']);
});

test('commercial pages render edited text while keeping their original structure', () => {
  const content = cloneContent(defaultContent);
  content.texts['page.coaching.title'] = 'Edited coaching title';
  const html = renderToStaticMarkup(React.createElement(ContentProvider, { content, editing: true }, React.createElement(CommercialPage, { slug: 'coaching' })));
  assert.ok(html.includes('Edited coaching title'));
  assert.ok(html.includes('data-content-id="page.coaching.title"'));
  assert.ok(html.includes('<ol>'));
  assert.ok(html.includes('/diagnostico-inicial'));
});
