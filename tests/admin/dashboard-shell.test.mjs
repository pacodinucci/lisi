import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../../src/modules/admin/dashboard.tsx', import.meta.url), 'utf8');

test('dashboard-01 composes the native inset shell around the existing editor', () => {
  assert.match(source, /<SidebarInset\b/);
  assert.match(source, /<Sidebar\b[^>]*variant="inset"/);
  assert.match(source, /<SidebarTrigger\b/);
  assert.match(source, /"--sidebar-width":\s*"calc\(var\(--spacing\) \* 72\)"/);
  for (const content of ['LISI', 'Contenido', 'Configuración', 'Editor de contenido', 'Aplicar local', 'Ver sitio web', 'SignOutButton', '/admin/preview']) {
    assert.ok(source.includes(content), `The dashboard must retain ${content}`);
  }
  assert.doesNotMatch(source, /Total Revenue|Total Visitors|Acme Inc\./);
});

test('collapsed admin navigation retains submenu layout while hiding it from interaction', () => {
  const css = readFileSync(new URL('../../src/app/globals.css', import.meta.url), 'utf8');
  for (const slot of ['sidebar-menu-sub', 'sidebar-menu-sub-button']) {
    assert.ok(css.includes(`.admin-layout [data-collapsible="icon"] [data-slot="${slot}"] { display: flex; }`), `Keep ${slot} in layout despite native icon-mode hiding`);
  }
  assert.ok(css.includes('.admin-layout [data-collapsible="icon"] .admin-content-submenu { visibility: hidden; }'));
});
