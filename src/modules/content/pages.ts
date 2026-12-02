import { commercialNavigation, commercialPages, positioning } from "../commercial/catalog";
import type { ContentSlot } from "./model";

export const editorAreas = [
  ['landing', 'Landing', '/'],
  ...commercialNavigation.map(page => [page.href.slice(1), page.label, page.href] as const),
  ['diagnostico-inicial', 'Diagnóstico inicial', '/diagnostico-inicial'],
  ['navbar', 'Navbar', '/'],
  ['footer', 'Footer', '/'],
] as const;

export const pageTexts: Record<string, string> = {};
export const pageSlots: ContentSlot[] = [];
function text(area: ContentSlot['area'], key: string, label: string, value: string, kind: 'text' | 'link' = 'text', section = 'Contenido') {
  const id = `page.${area}.${key}`;
  pageTexts[id] = value;
  pageSlots.push({ id, area, label, section, kind, multiline: kind === 'text' });
}
for (const [slug, page] of Object.entries(commercialPages)) {
  text(slug, 'title', 'Título', page.title);
  text(slug, 'positioning', 'Presentación', positioning);
  text(slug, 'description', 'Descripción', page.description);
  page.sections.forEach((section, index) => {
    text(slug, `section.${index}.title`, 'Título de sección', section.title, 'text', section.title);
    section.items.forEach((item, itemIndex) => text(slug, `section.${index}.item.${itemIndex}`, `Texto ${itemIndex + 1}`, item, 'text', section.title));
  });
  if (page.related) {
    text(slug, 'related.label', 'Texto del enlace relacionado', page.related.label);
    text(slug, 'related.href', 'Destino del enlace relacionado', page.related.href, 'link');
  }
  text(slug, 'contact.title', 'Título de contacto', 'Conversemos', 'text', 'Contacto');
  text(slug, 'contact.description', 'Descripción de contacto', 'Cada proceso se diseña a medida. Cuéntame qué necesitas.', 'text', 'Contacto');
}
text('landing', 'positioning', 'Presentación comercial', positioning);
text('landing', 'offers.eyebrow', 'Encabezado de servicios', 'COACHING Y TALLERES');
text('landing', 'offers.title', 'Título de servicios', 'Personas, equipos y');
text('landing', 'offers.emphasis', 'Título destacado', 'nuevas posibilidades.');
text('landing', 'offers.description', 'Descripción de servicios', 'Propuestas a medida, con objetivos claros y foco en las personas. Atención online para Latinoamérica y España.');
text('landing', 'offers.other', 'Otros servicios', 'También acompaño a las organizaciones en selección, estrategia y comunicación, diagnóstico organizacional y sostenibilidad.');
text('diagnostico-inicial', 'title', 'Título', 'Diagnóstico inicial');
text('diagnostico-inicial', 'positioning', 'Presentación', positioning);
text('diagnostico-inicial', 'description', 'Descripción', 'Cuéntame sobre tu organización y el desafío a abordar. Te respondo personalmente por WhatsApp o mail.');
for (const page of commercialNavigation) {
  const key = page.href.slice(1);
  text('navbar', `${key}.label`, page.label, page.label, 'text', 'Navegación actual');
  text('navbar', `${key}.href`, `Destino: ${page.label}`, page.href, 'link', 'Navegación actual');
}
text('footer', 'home.label', 'Enlace de inicio', 'LISI & CO · Inicio');
text('footer', 'home.href', 'Destino de inicio', '/', 'link');
text('footer', 'tagline', 'Descripción', 'Psicología organizacional y creatividad');
text('footer', 'contact.label', 'Enlace de contacto', 'Contacto');
text('footer', 'contact.href', 'Destino de contacto', '/contacto', 'link');
