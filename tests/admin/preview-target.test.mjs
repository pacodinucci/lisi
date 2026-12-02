import { test } from 'node:test';
import assert from 'node:assert/strict';
import { previewTarget } from '../../src/modules/admin/preview-target.ts';
import { cloneContent, defaultContent } from '../../src/modules/content/model.ts';

test('inserted commercial footer text keeps its anchor page and external preview URL', () => {
  const content = cloneContent(defaultContent);
  content.inserted.push({ id: 'extra-footer-regression', afterId: 'page.footer.tagline', content: 'Footer extra', style: {} });
  assert.deepEqual(previewTarget(content, 'footer', 'extra-footer-regression'), {
    page: 'contacto', commercial: true, href: '/contacto',
  });
});

test('direct footer, legacy footer, navigation and public pages keep their preview targets', () => {
  assert.deepEqual(previewTarget(defaultContent, 'footer', 'page.footer.tagline'), { page: 'contacto', commercial: true, href: '/contacto' });
  assert.deepEqual(previewTarget(defaultContent, 'footer', 'landing.text.060'), { page: 'landing', commercial: true, href: '/' });
  assert.deepEqual(previewTarget(defaultContent, 'navbar', 'navbar.#sobre-lisi'), { page: 'landing', commercial: false, href: '/' });
  assert.deepEqual(previewTarget(defaultContent, 'navbar', 'page.navbar.coaching.label'), { page: 'landing', commercial: true, href: '/' });
  assert.deepEqual(previewTarget(defaultContent, 'coaching', 'page.coaching.title'), { page: 'coaching', commercial: true, href: '/coaching' });
  const content = cloneContent(defaultContent);
  content.inserted.push({ id: 'extra-legacy-nav', afterId: 'navbar.#sobre-lisi', content: 'Nav extra', style: {} });
  assert.equal(previewTarget(content, 'navbar', 'extra-legacy-nav').commercial, false);
});
