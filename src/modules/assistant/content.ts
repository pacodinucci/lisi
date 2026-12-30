import { commercialPages } from "@/modules/commercial/catalog";

export const assistantIntroduction = "Soy el asistente de Lisi & Co. Puedo orientarte con preguntas y respuestas preparadas sobre sus servicios. Si necesitas algo más, puedes hablar con Lisi por WhatsApp.";
export const fallbackAnswer = "No tengo una respuesta preparada para esa consulta. Puedes escribir a Lisi por WhatsApp para que te responda personalmente.";

type AssistantFaq = { id: string; group: string; question: string; answer: string; pending?: boolean; serviceHref?: string };

/** Approved Annex 3 content only. Pending details are intentionally not guessed. */
export const assistantFaqs: readonly AssistantFaq[] = [
  { id: "faq-1", group: "Sobre Lisi & Co", question: "¿Qué es Lisi & Co?", answer: "Es una consultoría creativa que fusiona arte, desarrollo organizacional y gestión humana. Diseña experiencias a medida para personas y equipos.", serviceHref: "/sobre-mi" },
  { id: "faq-2", group: "Sobre Lisi & Co", question: "¿Quién es Lisi González?", answer: "Licenciada en Psicología (UBA), coach organizacional enfocada en cultura y artista plástica. Su experiencia en clínica, recursos humanos y sostenibilidad le permite comprender a las personas y a los equipos en profundidad.", serviceHref: "/sobre-mi" },
  { id: "faq-3", group: "Sobre Lisi & Co", question: "¿Qué diferencia a este coaching de otros?", answer: "Lisi es psicóloga organizacional. Su coaching combina esa mirada con el conocimiento de la cultura de cada empresa y un trabajo por objetivos, metas y resultados. No es cualquier coaching.", serviceHref: "/coaching" },
  { id: "faq-4", group: "Sobre Lisi & Co", question: "¿Qué servicios ofrece?", answer: "Coaching individual y grupal, talleres de habilidades blandas, jornadas de integración, transición de carrera (outplacement), selección, estrategia y comunicación, diagnóstico organizacional y proyectos de sostenibilidad.", serviceHref: "/contacto" },
  { id: "faq-5", group: "Sobre Lisi & Co", question: "¿Trabaja con empresas pequeñas?", answer: "Sí. Trabaja con empresas grandes, medianas y pequeñas, siempre cerca de las personas." },
  { id: "faq-6", group: "Sobre Lisi & Co", question: "¿Atiende organizaciones de otros países?", answer: "Sí, trabaja con organizaciones de Latinoamérica y España en modalidad online." },
  { id: "faq-7", group: "Coaching", question: "¿Cómo es el proceso de coaching?", answer: "Reunión inicial sin costo. Diagnóstico y definición de objetivos y metas. Sesiones de trabajo. Seguimiento y resultados.", serviceHref: "/coaching" },
  { id: "faq-8", group: "Coaching", question: "¿Cuál es la diferencia entre coaching individual y grupal?", answer: "El individual es un proceso uno a uno, para líderes, mandos medios o profesionales. El grupal trabaja con un equipo para alinear objetivos y mejorar cómo trabajan juntos.", serviceHref: "/coaching" },
  { id: "faq-9", group: "Coaching", question: "¿Cuánto dura un proceso?", answer: "La duración del proceso todavía debe confirmarse con Lisi. Escríbele por WhatsApp para conversar sobre tu caso.", pending: true, serviceHref: "/coaching" },
  { id: "faq-10", group: "Talleres y eventos", question: "¿Qué temas se trabajan en los talleres?", answer: `${commercialPages.talleres.sections[0].items.join(" · ")}. Siempre adaptados a la cultura de cada empresa.`, serviceHref: "/talleres" },
  { id: "faq-11", group: "Talleres y eventos", question: "¿Los talleres son estándar?", answer: "No. Cada taller se diseña según la cultura y las necesidades de la organización. Nunca son enlatados.", serviceHref: "/talleres" },
  { id: "faq-12", group: "Talleres y eventos", question: "¿Cuánto duran, cuántas personas participan y se pueden hacer online?", answer: "La duración, la cantidad de participantes y la modalidad del taller deben confirmarse con Lisi según la propuesta. Puedes consultarlo por WhatsApp.", pending: true, serviceHref: "/talleres" },
  { id: "faq-13", group: "Talleres y eventos", question: "¿Qué es una jornada de integración?", answer: "Es una experiencia diseñada a medida para unir y fortalecer a un equipo, por ejemplo en cierres de año, lanzamientos o procesos de cambio.", serviceHref: "/eventos" },
  { id: "faq-14", group: "Talleres y eventos", question: "¿En qué se diferencia un taller de un evento?", answer: commercialPages.eventos.sections.find(section => section.title === "¿Taller o jornada de integración?")!.items[0], serviceHref: "/eventos" },
  { id: "faq-15", group: "Transición de carrera", question: "¿Qué incluye el proceso de transición de carrera?", answer: `Es un trabajo uno a uno que incluye: ${commercialPages["transicion-de-carrera"].sections[0].items.join("; ")}.`, serviceHref: "/transicion-de-carrera" },
  { id: "faq-16", group: "Cómo empezar", question: "¿Cómo empiezo?", answer: "Con una reunión inicial sin costo: completando el formulario o escribiendo por WhatsApp. Si aparece el botón de agenda, también puedes elegir un horario. Lisi responde personalmente.", serviceHref: "/reunion-inicial" },
  { id: "faq-17", group: "Cómo empezar", question: "¿Cuánto cuesta?", answer: "La reunión inicial no tiene costo. El diagnóstico tiene costo y cada servicio se cotiza después según la propuesta.", serviceHref: "/reunion-inicial" },
  { id: "faq-18", group: "Cómo empezar", question: "¿Venden obras de arte?", answer: "Lisi es artista plástica. Para consultas sobre sus obras, escribe por WhatsApp y confirma los detalles directamente con ella.", pending: true },
];

export function getAssistantAnswer(id: string): string {
  return assistantFaqs.find(item => item.id === id)?.answer ?? fallbackAnswer;
}
