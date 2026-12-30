import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { CommercialPage } = require('../../src/modules/commercial/commercial-page.tsx');
const { ContentProvider } = require('../../src/modules/content/render-context.tsx');
const { defaultContent, cloneContent } = require('../../src/modules/content/model.ts');

for (const [slug, count] of [['coaching', 5], ['talleres', 3]]) {
  test(`${slug} defaults to collapsed native disclosures publicly and open editable answers in editor`, () => {
    const content = cloneContent(defaultContent);
    content.texts[`page.${slug}.faq.0.question`] = 'Custom question';
    content.texts[`page.${slug}.faq.0.answer`] = 'Custom answer';
    content.styles[`page.${slug}.faq.0.answer`] = { color: '#123456' };
    content.inserted.push({ id: 'extra-faq-note', afterId: `page.${slug}.faq.0.answer`, content: 'Extra answer note', style: {} });
    for (const editing of [false, true]) {
      const html = renderToStaticMarkup(createElement(ContentProvider, { content, editing }, createElement(CommercialPage, { slug })));
      const faq = html.match(new RegExp(`<section[^>]*aria-labelledby="${slug}-faq-title"[\\s\\S]*?<\\/section>`))?.[0];
      assert.ok(faq);
      assert.equal((faq.match(/<details/g) ?? []).length, count);
      assert.equal((faq.match(/<summary/g) ?? []).length, count);
      assert.equal((faq.match(/<details[^>]* open=""/g) ?? []).length, editing ? count : 0);
      assert.ok(faq.includes('Custom question'));
      assert.ok(faq.includes('Custom answer'));
      assert.ok(faq.includes('Extra answer note'));
      assert.ok(faq.includes('color:#123456'));
      if (editing) {
        assert.ok(faq.includes(`data-content-id="page.${slug}.faq.0.question"`));
        assert.ok(faq.includes(`data-content-id="page.${slug}.faq.0.answer"`));
      }
    }
  });
}
