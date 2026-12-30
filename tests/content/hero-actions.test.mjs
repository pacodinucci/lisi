import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { SitePage } = require('../../src/modules/content/site-page.tsx');

test('commercial hero contains contact actions and no separate contact strip', () => {
  const html = renderToStaticMarkup(createElement(SitePage, { commercial: true }));
  const hero = html.slice(html.indexOf('id="inicio"'), html.indexOf('id="servicios"'));
  assert.match(hero, /Agendar reunión inicial sin costo/);
  assert.match(hero, /Escribir por WhatsApp/);
  assert.doesNotMatch(hero, /Conocé mi trabajo|>Sobre mí</);
  assert.doesNotMatch(html, /home-contact-actions/);
  assert.match(hero, /commercial-contact-actions[\s\S]*Agendar reunión inicial sin costo[\s\S]*hero-side-note/);
});

test('noncommercial hero keeps its original actions', () => {
  const html = renderToStaticMarkup(createElement(SitePage));
  assert.match(html, /Conocé mi trabajo/);
  assert.match(html, /Sobre mí/);
  assert.doesNotMatch(html, /Agendar reunión inicial sin costo/);
});
