import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { CommercialPage } = require('../../src/modules/commercial/commercial-page.tsx');
const { ContentProvider } = require('../../src/modules/content/render-context.tsx');
const { defaultContent, cloneContent, contentSlots, upgradeContent } = require('../../src/modules/content/model.ts');
const { commercialPages } = require('../../src/modules/commercial/catalog.ts');
const render = (slug = 'coaching', content = defaultContent) => renderToStaticMarkup(createElement(ContentProvider, { content, editing: true }, createElement(CommercialPage, { slug })));
const section = (html, title) => html.split('<section').find(part => part.includes(`>${title}</span></h2>`))?.split('</section>')[0];

const duration = 'En la mayoría de los casos, mínimo 8 sesiones semanales de una hora, con agenda a consensuar. La cantidad exacta depende de cada consulta.';
const assignments = 'Consignas de ejecución sencilla entre sesiones, para llevar lo trabajado a la práctica.';
const topics = ['Liderazgo', 'Comunicación y oratoria', 'Marca personal y visibilidad', 'Toma de decisiones', 'Confianza y creencias limitantes', 'Gestión de equipos', 'Transición de carrera'];
const profiles = ['Un líder que acaba de asumir un rol y quiere hacerlo bien.', 'Un profesional que quiere ganar visibilidad y confianza.', 'Un equipo que necesita alinear objetivos y comunicarse mejor.', 'Una persona en transición que quiere diseñar su próximo paso.'];
const faqs = [
  ['¿Qué diferencia a este coaching de otros?', 'Soy psicóloga organizacional. Combino esa mirada con el conocimiento de la cultura de cada empresa y un trabajo por objetivos, metas y resultados. No es cualquier coaching.'],
  ['¿Cómo es el proceso?', 'Empezamos con una reunión inicial sin costo. Luego vienen el diagnóstico y el plan de objetivos y metas, las sesiones con consignas de ejecución sencilla entre encuentros, y el seguimiento de los resultados.'],
  ['¿Cuánto dura un proceso?', 'En la mayoría de los casos, un mínimo de 8 sesiones semanales de una hora, con agenda a consensuar, para lograr resultados duraderos. La cantidad exacta depende de cada consulta.'],
  ['¿Cuál es la diferencia entre coaching individual y grupal?', 'El individual es un proceso uno a uno, para líderes, mandos medios o profesionales. El grupal trabaja con un equipo para alinear objetivos y mejorar cómo trabajan juntos.'],
  ['¿El coaching es online?', 'Sí, puede ser online o presencial.'],
];

test('coaching explains its differentiator and continuity, not isolated sessions', () => {
  assert.ok(render().includes('No es cualquier coaching. Combina psicología organizacional, conocimiento de la cultura de cada empresa y trabajo por metas concretas. Los cambios de hábitos llevan tiempo, por eso trabajo procesos con continuidad, no sesiones sueltas.'));
});

test('coaching renders the five process steps in order with qualified duration and assignments', () => {
  const process = section(render(), 'Cómo es un proceso');
  assert.ok(process, 'process section must be present');
  assert.equal((process.match(/<li>/g) ?? []).length, 5);
  assert.match(process, /<ol>/);
  const steps = ['Reunión inicial sin costo.', 'Diagnóstico y plan con objetivos y metas.', duration, assignments, 'Seguimiento de resultados y cierre.'];
  let previous = -1;
  for (const step of steps) {
    const position = process.indexOf(step);
    assert.ok(position > previous, `missing or out-of-order step: ${step}`);
    previous = position;
  }
});

test('coaching includes all seven topics, three modalities and four intended profiles', () => {
  const html = render();
  for (const value of topics) assert.ok(section(html, 'Temas frecuentes')?.includes(value), value);
  for (const value of ['Coaching individual (uno a uno)', 'Coaching grupal y de equipos', 'Online o presencial']) assert.ok(section(html, 'Modalidades')?.includes(value), value);
  for (const value of profiles) assert.ok(section(html, '¿Es para ti?')?.includes(value), value);
});

test('coaching ends its content with five editable first-person FAQ disclosures before contact', () => {
  const html = render();
  const faq = html.match(/<section[^>]*aria-labelledby="coaching-faq-title"[\s\S]*?<\/section>/)?.[0];
  assert.ok(faq, 'FAQ region must be present');
  assert.ok(faq.includes('Preguntas frecuentes'));
  assert.equal((faq.match(/<h3>/g) ?? []).length, 5);
  for (const [question, answer] of faqs) {
    assert.ok(faq.includes(question), question);
    assert.ok(faq.includes(answer), answer);
  }
  assert.equal((faq.match(/<details/g) ?? []).length, 5);
  assert.equal((faq.match(/<summary/g) ?? []).length, 5);
  assert.doesNotMatch(faq, /<button|pending|Lisi trabaja/);
  assert.ok(html.indexOf(faq) > html.indexOf('Temas frecuentes'));
  assert.ok(html.indexOf(faq) < html.indexOf('class="commercial-contact"'));
});

test('new coaching content is editable and upgrades keep existing slot identities, styles and inserted text', () => {
  const old = cloneContent(defaultContent);
  // Simulate a saved document from before this addition.
  for (const id of Object.keys(old.texts)) {
    if (id.startsWith('page.coaching.faq.') || id.startsWith('page.coaching.section.5.') || id === 'page.coaching.section.2.item.4' || id === 'page.coaching.section.1.item.2' || /^page\.coaching\.section\.3\.item\.[123]$/.test(id)) delete old.texts[id];
  }
  old.texts['page.coaching.section.1.item.0'] = 'Saved individual modality';
  old.texts['page.coaching.section.2.item.3'] = 'Saved process closure';
  old.texts['page.coaching.section.4.item.0'] = 'Saved credentials';
  old.styles['page.coaching.section.2.item.3'] = { color: '#123456' };
  old.inserted.push({ id: 'extra-coaching-note', afterId: 'page.coaching.section.2.item.3', content: 'Saved closing note', style: {} });
  const before = structuredClone(old);
  const upgraded = upgradeContent(old);
  assert.deepEqual(old, before, 'upgrade must not mutate saved input');
  assert.deepEqual(upgraded.styles, before.styles);
  assert.deepEqual(upgraded.inserted, before.inserted);
  for (const [id, value] of Object.entries(before.texts)) assert.equal(upgraded.texts[id], value, id);
  const html = render('coaching', upgraded);
  const process = section(html, 'Cómo es un proceso');
  assert.ok(process?.includes(assignments));
  assert.ok(process.indexOf(assignments) < process.indexOf('Saved process closure'));
  assert.ok(process.includes('Saved closing note'));
  assert.ok(section(html, 'Modalidades')?.includes('Saved individual modality'));
  assert.ok(section(html, 'Por qué conmigo')?.includes('Saved credentials'));
  const slots = contentSlots.filter(slot => slot.area === 'coaching');
  assert.equal(new Set(slots.map(slot => slot.id)).size, slots.length);
  for (const slot of slots) {
    assert.equal(typeof upgraded.texts[slot.id], 'string', slot.id);
    const edited = cloneContent(defaultContent);
    edited.texts[slot.id] = `Edited ${slot.id}`;
    assert.ok(render('coaching', edited).includes(`Edited ${slot.id}`), slot.id);
  }
});

test('coaching retains credentials and initial-meeting and WhatsApp actions', () => {
  const html = render();
  assert.ok(html.includes('Soy Licenciada en Psicología (UBA), con experiencia en clínica, recursos humanos y sostenibilidad.'));
  assert.match(html, /href="\/reunion-inicial"[^>]*>Agendar reunión inicial sin costo/);
  assert.match(html, /href="https:\/\/wa.me\/5491130745282\?text=[^"]+"[^>]*>[\s\S]*?Escribir por WhatsApp/);
});

test('other commercial pages retain section order, text and contact actions without coaching FAQs', () => {
  for (const slug of ['talleres', 'eventos', 'transicion-de-carrera', 'sobre-mi', 'contacto']) {
    const html = render(slug);
    let previous = -1;
    const page = commercialPages[slug];
    const order = page.sectionOrder ?? page.sections.map((_, index) => index);
    for (const index of order) {
      const entry = page.sections[index];
      const escapedTitle = entry.title.replaceAll('&', '&amp;');
      const position = html.indexOf(`>${escapedTitle}</span></h2>`);
      assert.ok(position > previous, `${slug}: ${entry.title}`);
      previous = position;
      for (const item of entry.items) assert.ok(html.includes(item), item);
    }
    assert.doesNotMatch(html, /coaching-faq-title/);
    assert.ok(html.includes('commercial-contact'));
    assert.ok(html.includes(slug === 'eventos' ? 'Solicitar propuesta para mi evento' : 'Agendar reunión inicial sin costo'));
  }
});
