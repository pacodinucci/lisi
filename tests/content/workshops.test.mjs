import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { CommercialPage } = require('../../src/modules/commercial/commercial-page.tsx');
const { ContentProvider } = require('../../src/modules/content/render-context.tsx');
const { defaultContent, cloneContent, contentSlots, upgradeContent } = require('../../src/modules/content/model.ts');
const render = (content = defaultContent) => renderToStaticMarkup(createElement(ContentProvider, { content, editing: true }, createElement(CommercialPage, { slug: 'talleres' })));
const section = (html, index) => html.match(new RegExp(`<section data-section="${index}">[\\s\\S]*?<\\/section>`))?.[0];
const introduction = 'Cada taller se diseña con el cliente según la necesidad, la cantidad de participantes y la modalidad: presencial, online o híbrido.';
const dynamics = 'Uso dinámicas participativas, incluida la pintura colaborativa, adaptadas a cada equipo.';
const recommendation = 'Recomiendo trabajar en un ciclo de 3 talleres: los cambios de hábitos llevan tiempo y requieren práctica y seguimiento para sostenerse.';
const objectives = ['Taller 1: abrir la mirada y acordar el objetivo.', 'Taller 2: practicar nuevas conductas con casos reales del equipo.', 'Taller 3: consolidar los cambios y definir cómo sostenerlos.'];
const faqs = [
  ['¿Qué temas se trabajan?', 'Comunicación efectiva, escucha activa, feedback, reuniones que funcionan, liderazgo y trabajo en equipo, siempre adaptados a la cultura de cada empresa.'],
  ['¿Los talleres son estándar?', 'No. Diseño cada taller según la cultura y las necesidades de la organización. Nunca son enlatados.'],
  ['¿Cuánto duran, cuántas personas participan y se pueden hacer online?', 'Lo definimos juntos según la necesidad: presencial, online o híbrido. Suelo recomendar un ciclo de 3 talleres, porque los cambios de hábitos llevan tiempo.'],
];

test('workshops explains adaptation to needs, participants and three modalities', () => {
  const html = render();
  assert.ok(section(html, 1)?.includes(introduction));
  assert.ok(section(html, 1)?.includes(dynamics));
  for (const mode of ['Presencial', 'Online', 'Híbrida']) assert.ok(section(html, 4)?.includes(mode));
});

test('workshops recommends three numbered workshops with their exact objectives', () => {
  const cycle = section(render(), 3);
  assert.ok(cycle?.includes(recommendation));
  assert.match(cycle, /<ol>/);
  assert.equal((cycle.match(/<li>/g) ?? []).length, 3);
  let previous = -1;
  for (const objective of objectives) {
    const position = cycle.indexOf(objective);
    assert.ok(position > previous, objective);
    previous = position;
  }
});

test('workshops ends with three first-person FAQ disclosures and preserves topics and contacts', () => {
  const html = render();
  const faq = html.match(/<section[^>]*aria-labelledby="talleres-faq-title"[\s\S]*?<\/section>/)?.[0];
  assert.ok(faq);
  assert.equal((faq.match(/class="commercial-faq-item"/g) ?? []).length, 3);
  for (const [question, answer] of faqs) { assert.ok(faq.includes(question)); assert.ok(faq.includes(answer)); }
  assert.equal((faq.match(/<details/g) ?? []).length, 3);
  assert.equal((faq.match(/<summary/g) ?? []).length, 3);
  assert.doesNotMatch(faq, /<button/);
  assert.ok(html.indexOf(faq) < html.indexOf('class="commercial-contact"'));
  for (const topic of ['Comunicación efectiva', 'Escucha activa', 'Feedback que construye', 'Reuniones que funcionan', 'Liderazgo según la cultura de cada organización', 'Trabajo en equipo']) assert.ok(section(html, 0)?.includes(topic));
  assert.match(html, /href="\/eventos"/);
  assert.match(html, /href="\/reunion-inicial"/);
  assert.match(html, /href="https:\/\/wa.me\/5491130745282\?text=/);
  assert.ok(html.includes('Conversemos sobre el desafío que necesita abordar tu organización.'));
  assert.doesNotMatch(html, /Mapei|garantizados|máximo de participantes/);
});

test('workshop editor keeps old slot meanings while new slots are editable and upgraded', () => {
  const old = cloneContent(defaultContent);
  for (const id of Object.keys(old.texts)) {
    if (/^page\.talleres\.(faq\.|section\.[34]\.)/.test(id)) delete old.texts[id];
  }
  old.texts['page.talleres.section.0.item.0'] = 'Saved topic';
  old.texts['page.talleres.section.1.item.0'] = 'Saved dynamics';
  old.texts['page.talleres.section.1.item.1'] = '';
  old.texts['page.talleres.section.2.item.0'] = 'Saved invitation';
  old.styles['page.talleres.section.1.item.0'] = { color: '#123456' };
  old.inserted.push({ id: 'extra-workshop-note', afterId: 'page.talleres.section.1.item.0', content: 'Saved note', style: {} });
  const before = structuredClone(old);
  const upgraded = upgradeContent(old);
  assert.deepEqual(old, before);
  assert.deepEqual(upgraded.styles, before.styles);
  assert.deepEqual(upgraded.inserted, before.inserted);
  for (const [id, value] of Object.entries(before.texts)) assert.equal(upgraded.texts[id], value, id);
  const html = render(upgraded);
  assert.ok(section(html, 0)?.includes('Saved topic'));
  assert.ok(section(html, 1)?.includes('Saved dynamics'));
  assert.ok(section(html, 1)?.includes('Saved note'));
  assert.ok(section(html, 2)?.includes('Saved invitation'));
  assert.ok(section(html, 3)?.includes(recommendation));
  const slots = contentSlots.filter(slot => slot.area === 'talleres');
  assert.equal(new Set(slots.map(slot => slot.id)).size, slots.length);
  for (const slot of slots) {
    assert.equal(typeof upgraded.texts[slot.id], 'string', slot.id);
    const edited = cloneContent(defaultContent);
    edited.texts[slot.id] = `Edited ${slot.id}`;
    assert.ok(render(edited).includes(`Edited ${slot.id}`), slot.id);
  }
});
