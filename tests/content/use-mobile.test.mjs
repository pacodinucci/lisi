import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
const require = createRequire(import.meta.url);
const React = require('react');
const { useIsMobile } = require('../../src/hooks/use-mobile.ts');

test('mobile hook renders the same false server snapshot without browser globals', () => {
  function Probe() { return createElement('span', null, String(useIsMobile())); }
  assert.equal(renderToStaticMarkup(createElement(Probe)), '<span>false</span>');
});

test('mobile hook observes the 768px boundary and removes its media listener', () => {
  let change;
  let removed;
  let reads;
  const media = {
    matches: false,
    addEventListener: (event, listener) => { assert.equal(event, 'change'); change = listener; },
    removeEventListener: (event, listener) => { assert.equal(event, 'change'); removed = listener; },
  };
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { matchMedia: query => { assert.equal(query, '(max-width: 767px)'); return media; } } });
  const snapshot = mock.method(React, 'useSyncExternalStore', (subscribe, getSnapshot, getServerSnapshot) => {
    reads = { subscribe, getSnapshot, getServerSnapshot };
    return getSnapshot();
  });
  try {
    assert.equal(useIsMobile(), false);
    assert.equal(reads.getServerSnapshot(), false);
    let notifications = 0;
    const unsubscribe = reads.subscribe(() => { notifications++; });
    media.matches = true;
    change();
    assert.equal(notifications, 1);
    assert.equal(reads.getSnapshot(), true);
    media.matches = false;
    change();
    assert.equal(notifications, 2);
    assert.equal(reads.getSnapshot(), false);
    unsubscribe();
    assert.equal(removed, change);
  } finally {
    snapshot.mock.restore();
    if (originalWindow) Object.defineProperty(globalThis, 'window', originalWindow);
    else delete globalThis.window;
  }
});
