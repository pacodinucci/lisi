import { commercialNavigation, commercialPages, positioning } from "../commercial/catalog";
import type { ContentSlot } from "./model";

export const editorAreas = [
  ['landing', 'Landing', '/'],
  ...commercialNavigation.map(page => [page.href.slice(1), page.label, page.href] as const),
  ['diagnostico-inicial', 'Reunión inicial', '/reunion-inicial'],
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
    if (section.description) text(slug, `section.${index}.description`, 'Descripción de sección', section.description, 'text', section.title);
    section.items.forEach((item, itemIndex) => text(slug, `section.${index}.item.${itemIndex}`, `Texto ${itemIndex + 1}`, item, 'text', section.title));
  });
  const faq = page.faq;
  if (faq) {
    text(slug, 'faq.title', 'Título de preguntas frecuentes', faq.title, 'text', faq.title);
    faq.items.forEach((item, index) => {
      text(slug, `faq.${index}.question`, `Pregunta ${index + 1}`, item.question, 'text', faq.title);
      text(slug, `faq.${index}.answer`, `Respuesta ${index + 1}`, item.answer, 'text', faq.title);
    });
  }
  if (page.related) {
    text(slug, 'related.label', 'Texto del enlace relacionado', page.related.label);
    text(slug, 'related.href', 'Destino del enlace relacionado', page.related.href, 'link');
  }
  text(slug, 'contact.title', 'Título de contacto', 'Conversemos', 'text', 'Contacto');
  text(slug, 'contact.description', 'Descripción de contacto', 'Cada proceso se diseña a medida. Cuéntame qué necesitas.', 'text', 'Contacto');
}
text('sobre-mi', 'art.title', 'Título', 'Mi obra', 'text', 'Mi obra');
text('sobre-mi', 'art.description', 'Presentación de la obra', 'Soy artista plástica. La galería online se suma próximamente; mientras tanto, las consultas se hacen por WhatsApp.', 'text', 'Mi obra');
text('sobre-mi', 'art.cta.label', 'Texto del botón', 'Consultar por mis obras', 'text', 'Mi obra');
text('sobre-mi', 'art.cta.href', 'Enlace de consulta', `https://wa.me/5491130745282?text=${encodeURIComponent('Hola Lisi, me interesa conocer tus obras de arte.')}`, 'link', 'Mi obra');
text('landing', 'positioning', 'Presentación comercial', positioning);
text('landing', 'offers.eyebrow', 'Encabezado de servicios', 'COACHING Y TALLERES');
text('landing', 'offers.title', 'Título de servicios', 'Personas, equipos y');
text('landing', 'offers.emphasis', 'Título destacado', 'nuevas posibilidades.');
text('landing', 'offers.description', 'Descripción de servicios', 'Propuestas a medida, con objetivos claros y foco en las personas. Atención online para Latinoamérica y España.');
text('landing', 'offers.other', 'Otros servicios', 'También acompaño a las organizaciones en selección, estrategia y comunicación, diagnóstico organizacional y sostenibilidad.');
text('landing', 'how-to-start.title', 'Título', 'Cómo empezar', 'text', 'Cómo empezar');
const startingSteps = [
  ['Reunión inicial — sin costo', 'Conocemos tu pedido y tus objetivos, online o presencial.'],
  ['Diagnóstico — con costo', 'Relevamiento más profundo, base de la propuesta.'],
  ['Propuesta y ejecución', 'Coaching, taller o evento a medida.'],
] as const;
startingSteps.forEach(([title, description], index) => {
  text('landing', `how-to-start.step.${index + 1}.title`, `Paso ${index + 1}: título`, title, 'text', 'Cómo empezar');
  text('landing', `how-to-start.step.${index + 1}.description`, `Paso ${index + 1}: descripción`, description, 'text', 'Cómo empezar');
});
// Preserve stored slot IDs and preview keys when changing the public route.
text('diagnostico-inicial', 'title', 'Título', 'Reunión inicial');
text('diagnostico-inicial', 'positioning', 'Presentación', positioning);
text('diagnostico-inicial', 'description', 'Descripción', 'La reunión inicial no tiene costo. Cuéntame tu pedido y tus objetivos. El diagnóstico y los servicios se cotizan después. Te respondo personalmente por WhatsApp o mail.');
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
