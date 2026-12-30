import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { CommercialPage } = require('../../src/modules/commercial/commercial-page.tsx');
const { ContentProvider } = require('../../src/modules/content/render-context.tsx');
const { defaultContent, cloneContent, contentSlots, upgradeContent } = require('../../src/modules/content/model.ts');

const render = (slug, content = defaultContent) => renderToStaticMarkup(createElement(ContentProvider, { content, editing: true }, createElement(CommercialPage, { slug })));

test('About includes editable Mi obra and an art-specific WhatsApp inquiry without invented artworks', () => {
  const html = render('sobre-mi');
  const section = html.match(/<section id="mi-obra"[\s\S]*?<\/section>/)?.[0];
  assert.ok(section, 'Mi obra must be a section within About');
  assert.match(section, /Mi obra/);
  assert.match(section, /La galería online se suma próximamente/);
  assert.match(section, /Consultar por mis obras/);
  assert.doesNotMatch(section, /<img|precio|comprar|carrito/i);
  const href = section.match(/href="([^"]+)"/)?.[1];
  const url = new URL(href);
  assert.equal(url.origin + url.pathname, 'https://wa.me/5491130745282');
  assert.equal(url.searchParams.get('text'), 'Hola Lisi, me interesa conocer tus obras de arte.');
  for (const key of ['title', 'description', 'cta.label', 'cta.href']) {
    assert.ok(contentSlots.some(slot => slot.id === `page.sobre-mi.art.${key}` && slot.area === 'sobre-mi'));
  }
  const content = cloneContent(defaultContent);
  content.texts['page.sobre-mi.art.title'] = 'Obras de Lisi';
  assert.match(render('sobre-mi', content), /Obras de Lisi/);
  const old = cloneContent(defaultContent);
  for (const key of Object.keys(old.texts).filter(key => key.startsWith('page.sobre-mi.art.'))) delete old.texts[key];
  old.texts['page.sobre-mi.title'] = 'Existing about title';
  assert.equal(upgradeContent(old).texts['page.sobre-mi.art.title'], 'Mi obra');
  assert.equal(upgradeContent(old).texts['page.sobre-mi.title'], 'Existing about title');
});

test('other service pages keep their sections and contact actions without the art section', () => {
  for (const slug of ['coaching', 'talleres', 'eventos', 'transicion-de-carrera', 'contacto']) {
    const html = render(slug);
    assert.doesNotMatch(html, /id="mi-obra"/);
    assert.match(html, /commercial-contact/);
    assert.match(html, slug === 'eventos' ? /Solicitar propuesta para mi evento/ : /Agendar reunión inicial sin costo/);
  }
});
