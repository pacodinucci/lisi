import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { SitePage } = require('../../src/modules/content/site-page.tsx');
const { ContentProvider } = require('../../src/modules/content/render-context.tsx');
const { defaultContent, cloneContent, contentSlots, upgradeContent } = require('../../src/modules/content/model.ts');

const steps = [
  ['Reunión inicial — sin costo', 'Conocemos tu pedido y tus objetivos, online o presencial.'],
  ['Diagnóstico — con costo', 'Relevamiento más profundo, base de la propuesta.'],
  ['Propuesta y ejecución', 'Coaching, taller o evento a medida.'],
];
const render = (content = defaultContent, commercial = true) => renderToStaticMarkup(createElement(ContentProvider, { content, editing: false }, createElement(SitePage, { commercial })));
const sectionOf = html => html.match(/<section id="como-empezar"[\s\S]*?<\/section>/)?.[0];

 test('home explains the three ordered steps and costs after client logos and before alliance', () => {
  const html = render();
  const section = sectionOf(html);
  assert.ok(section, 'Cómo empezar must appear on the commercial home');
  assert.equal(html.match(/id="como-empezar"/g)?.length, 1);
  assert.match(section, /aria-labelledby="how-to-start-title"/);
  assert.match(section, /<h2[^>]*id="how-to-start-title"[^>]*><span[^>]*>Cómo empezar<\/span><\/h2>/);
  assert.match(section, /<ol[\s\S]*<\/ol>/);
  const items = section.match(/<li\b[\s\S]*?<\/li>/g) ?? [];
  assert.equal(items.length, 3);
  steps.forEach(([title, description], index) => {
    assert.ok(items[index].includes(title));
    assert.ok(items[index].includes(description));
    assert.ok(items[index].includes(`0${index + 1}`));
  });
  assert.ok(html.indexOf('class="trust ') < html.indexOf('id="como-empezar"'));
  assert.ok(html.indexOf('id="como-empezar"') < html.indexOf('class="alliance '));
});

test('new section reuses meeting and WhatsApp actions without a calendar or form', () => {
  const section = sectionOf(render());
  assert.ok(section);
  assert.match(section, /href="\/reunion-inicial"[^>]*>Agendar reunión inicial sin costo<\/a>/);
  assert.match(section, /href="https:\/\/wa.me\/5491130745282\?text=[^"]+" target="_blank" rel="noopener noreferrer"/);
  assert.match(section, /Escribir por WhatsApp/);
  assert.doesNotMatch(section, /<form|<iframe|Agendar reunión<\/a>/);
});

test('all step texts are editable and old content receives defaults without overwriting edits', () => {
  const ids = ['title', ...steps.flatMap((_, index) => [`step.${index + 1}.title`, `step.${index + 1}.description`])].map(key => `page.landing.how-to-start.${key}`);
  const edited = cloneContent(defaultContent);
  for (const [index, id] of ids.entries()) {
    assert.ok(contentSlots.some(slot => slot.id === id && slot.area === 'landing' && slot.kind === 'text'));
    edited.texts[id] = `Edited copy ${index}`;
  }
  const section = sectionOf(render(edited));
  assert.ok(section);
  ids.forEach((_, index) => assert.ok(section.includes(`Edited copy ${index}`)));
  const old = cloneContent(defaultContent);
  ids.forEach(id => delete old.texts[id]);
  old.texts['landing.text.001'] = 'Existing home title';
  const upgraded = upgradeContent(old);
  assert.equal(upgraded.texts[ids[0]], 'Cómo empezar');
  assert.equal(upgraded.texts['landing.text.001'], 'Existing home title');
  assert.ok(sectionOf(render(upgraded)));
  assert.equal(upgradeContent(edited).texts[ids[0]], 'Edited copy 0');
});

test('noncommercial home keeps original actions and does not gain the new section', () => {
  const html = render(defaultContent, false);
  assert.equal(sectionOf(html), undefined);
  assert.match(html, /Conocé mi trabajo/);
  assert.match(html, /Sobre mí/);
  assert.doesNotMatch(html, /Agendar reunión inicial sin costo/);
});
