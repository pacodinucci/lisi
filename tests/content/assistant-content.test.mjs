import { test } from 'node:test';
import assert from 'node:assert/strict';

const questions = ['¿Qué es Lisi & Co?', '¿Quién es Lisi González?', '¿Qué diferencia a este coaching de otros?', '¿Qué servicios ofrece?', '¿Trabaja con empresas pequeñas?', '¿Atiende organizaciones de otros países?', '¿Cómo es el proceso de coaching?', '¿Cuál es la diferencia entre coaching individual y grupal?', '¿Cuánto dura un proceso?', '¿Qué temas se trabajan en los talleres?', '¿Los talleres son estándar?', '¿Cuánto duran, cuántas personas participan y se pueden hacer online?', '¿Qué es una jornada de integración?', '¿En qué se diferencia un taller de un evento?', '¿Qué incluye el proceso de transición de carrera?', '¿Cómo empiezo?', '¿Cuánto cuesta?', '¿Venden obras de arte?'];

test('all 18 approved questions have unique ordered identifiers and prepared answers', async () => {
  const { assistantFaqs, getAssistantAnswer, assistantIntroduction } = await import('../../src/modules/assistant/content.ts');
  assert.equal(assistantFaqs.length, 18);
  assert.deepEqual(assistantFaqs.map(item => item.question), questions);
  assert.deepEqual(assistantFaqs.map(item => item.id), questions.map((_, i) => `faq-${i + 1}`));
  assert.match(assistantIntroduction, /asistente de Lisi & Co/i);
  assert.match(assistantIntroduction, /preparadas/i);
  for (const item of assistantFaqs) {
    assert.ok(item.group && item.answer);
    assert.equal(getAssistantAnswer(item.id), item.answer);
    assert.doesNotMatch(item.answer, /\[CONFIRMAR\]|a completar|lo completo en breve|garantiz|\$|€|\d+\s*(sesiones|horas|meses|semanas)/i);
    if (item.serviceHref) assert.match(item.serviceHref, /^\/(coaching|talleres|eventos|transicion-de-carrera|sobre-mi|contacto|reunion-inicial)$/);
  }
});

test('coaching process answer remains available independently of public section headings', async () => {
  const { getAssistantAnswer } = await import('../../src/modules/assistant/content.ts');
  assert.equal(getAssistantAnswer('faq-7'), 'Reunión inicial sin costo. Diagnóstico y definición de objetivos y metas. Sesiones de trabajo. Seguimiento y resultados.');
});

test('pending durations, participant capacity and art questions hand off without inventing availability', async () => {
  const { assistantFaqs } = await import('../../src/modules/assistant/content.ts');
  for (const id of ['faq-9', 'faq-12', 'faq-18']) {
    const item = assistantFaqs.find(item => item.id === id);
    assert.equal(item.pending, true);
    assert.match(item.answer, /WhatsApp/);
  }
  assert.doesNotMatch(assistantFaqs[17].answer, /próximamente|compra|disponible/i);
  assert.match(assistantFaqs[16].answer, /El diagnóstico tiene costo/);
  assert.doesNotMatch(assistantFaqs[15].answer, /reserva|agenda disponible|agendando una reunión/i);
});

test('unknown IDs and prototype keys fail safely to the WhatsApp handoff', async () => {
  const { getAssistantAnswer, fallbackAnswer } = await import('../../src/modules/assistant/content.ts');
  for (const id of ['', 'missing', 'constructor', '__proto__', 'faq-99']) assert.equal(getAssistantAnswer(id), fallbackAnswer);
  assert.match(fallbackAnswer, /WhatsApp/);
});
