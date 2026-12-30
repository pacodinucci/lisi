export const positioning = "Psicología organizacional + creatividad + resultados.";

export const commercialNavigation = [
  { href: "/coaching", label: "Coaching" },
  { href: "/talleres", label: "Talleres" },
  { href: "/eventos", label: "Eventos" },
  { href: "/transicion-de-carrera", label: "Transición de carrera" },
  { href: "/sobre-mi", label: "Sobre mí" },
  { href: "/contacto", label: "Contacto" },
] as const;

type CommercialPage = {
  title: string;
  description: string;
  sections: { title: string; description?: string; items: string[]; ordered?: boolean; itemOrder?: number[] }[];
  sectionOrder?: number[];
  faq?: { title: string; items: { question: string; answer: string }[] };
  related?: { href: string; label: string };
};

export const commercialPages: Record<string, CommercialPage> = {
  coaching: {
    title: "Coaching con mirada de psicóloga organizacional",
    description: "Procesos individuales y grupales, con objetivos claros y foco en resultados.",
    sections: [
      { title: "Por qué es distinto", items: ["No es cualquier coaching. Combina psicología organizacional, conocimiento de la cultura de cada empresa y trabajo por metas concretas. Los cambios de hábitos llevan tiempo, por eso trabajo procesos con continuidad, no sesiones sueltas."] },
      { title: "Modalidades", items: ["Coaching individual (uno a uno)", "Coaching grupal y de equipos", "Online o presencial"] },
      // Keep existing section and item indexes as editor identities. The new assignment
      // step is appended in storage and displayed before the existing closing step.
      { title: "Cómo es un proceso", ordered: true, itemOrder: [0, 1, 2, 4, 3], items: ["Reunión inicial sin costo.", "Diagnóstico y plan con objetivos y metas.", "En la mayoría de los casos, mínimo 8 sesiones semanales de una hora, con agenda a consensuar. La cantidad exacta depende de cada consulta.", "Seguimiento de resultados y cierre.", "Consignas de ejecución sencilla entre sesiones, para llevar lo trabajado a la práctica."] },
      { title: "¿Es para ti?", items: ["Un líder que acaba de asumir un rol y quiere hacerlo bien.", "Un profesional que quiere ganar visibilidad y confianza.", "Un equipo que necesita alinear objetivos y comunicarse mejor.", "Una persona en transición que quiere diseñar su próximo paso."] },
      { title: "Por qué conmigo", items: ["Soy Licenciada en Psicología (UBA), con experiencia en clínica, recursos humanos y sostenibilidad."] },
      { title: "Temas frecuentes", items: ["Liderazgo", "Comunicación y oratoria", "Marca personal y visibilidad", "Toma de decisiones", "Confianza y creencias limitantes", "Gestión de equipos", "Transición de carrera"] },
    ],
    faq: {
      title: "Preguntas frecuentes",
      items: [
        { question: "¿Qué diferencia a este coaching de otros?", answer: "Soy psicóloga organizacional. Combino esa mirada con el conocimiento de la cultura de cada empresa y un trabajo por objetivos, metas y resultados. No es cualquier coaching." },
        { question: "¿Cómo es el proceso?", answer: "Empezamos con una reunión inicial sin costo. Luego vienen el diagnóstico y el plan de objetivos y metas, las sesiones con consignas de ejecución sencilla entre encuentros, y el seguimiento de los resultados." },
        { question: "¿Cuánto dura un proceso?", answer: "En la mayoría de los casos, un mínimo de 8 sesiones semanales de una hora, con agenda a consensuar, para lograr resultados duraderos. La cantidad exacta depende de cada consulta." },
        { question: "¿Cuál es la diferencia entre coaching individual y grupal?", answer: "El individual es un proceso uno a uno, para líderes, mandos medios o profesionales. El grupal trabaja con un equipo para alinear objetivos y mejorar cómo trabajan juntos." },
        { question: "¿El coaching es online?", answer: "Sí, puede ser online o presencial." },
      ],
    },
  },
  talleres: {
    title: "Talleres de habilidades blandas para equipos y líderes",
    description: "Diseñados según la cultura de cada empresa. Nunca enlatados.",
    sections: [
      { title: "Temas que podemos trabajar", items: ["Comunicación efectiva", "Escucha activa", "Feedback que construye", "Reuniones que funcionan", "Liderazgo según la cultura de cada organización", "Trabajo en equipo"] },
      { title: "Cómo trabajo", itemOrder: [1, 0], items: ["Uso dinámicas participativas, incluida la pintura colaborativa, adaptadas a cada equipo.", "Cada taller se diseña con el cliente según la necesidad, la cantidad de participantes y la modalidad: presencial, online o híbrido."] },
      { title: "¿Quieres un taller para tu equipo?", items: ["Conversemos sobre el desafío que necesita abordar tu organización."] },
      { title: "Un ciclo de 3 talleres", description: "Recomiendo trabajar en un ciclo de 3 talleres: los cambios de hábitos llevan tiempo y requieren práctica y seguimiento para sostenerse.", ordered: true, items: ["Taller 1: abrir la mirada y acordar el objetivo.", "Taller 2: practicar nuevas conductas con casos reales del equipo.", "Taller 3: consolidar los cambios y definir cómo sostenerlos."] },
      { title: "Modalidades", items: ["Presencial", "Online", "Híbrida"] },
    ],
    // Presentation order is independent of the existing positional editor IDs.
    sectionOrder: [1, 4, 3, 0, 2],
    faq: {
      title: "Preguntas frecuentes",
      items: [
        { question: "¿Qué temas se trabajan?", answer: "Comunicación efectiva, escucha activa, feedback, reuniones que funcionan, liderazgo y trabajo en equipo, siempre adaptados a la cultura de cada empresa." },
        { question: "¿Los talleres son estándar?", answer: "No. Diseño cada taller según la cultura y las necesidades de la organización. Nunca son enlatados." },
        { question: "¿Cuánto duran, cuántas personas participan y se pueden hacer online?", answer: "Lo definimos juntos según la necesidad: presencial, online o híbrido. Suelo recomendar un ciclo de 3 talleres, porque los cambios de hábitos llevan tiempo." },
      ],
    },
    related: { href: "/eventos", label: "¿Buscas una jornada de integración? Mira Eventos." },
  },
  eventos: {
    title: "Jornadas de integración diseñadas a medida",
    description: "Experiencias que unen a los equipos y dejan huella.",
    sections: [
      { title: "Un encuentro con propósito", items: ["Para cierres de año, lanzamientos, procesos de cambio o equipos que quieren conectar."] },
      { title: "Cómo se construye una jornada", ordered: true, items: ["Conversación inicial.", "Diseño a medida.", "Jornada.", "Cierre con aprendizajes."] },
      { title: "¿Taller o jornada de integración?", items: ["El taller desarrolla una habilidad; la jornada integra y fortalece el vínculo."] },
    ],
    related: { href: "/talleres", label: "¿Buscas desarrollar una habilidad? Mira Talleres." },
  },
  "transicion-de-carrera": {
    title: "Transición de carrera",
    description: "Un proceso uno a uno para acompañar tu próximo paso profesional.",
    sections: [
      { title: "El proceso incluye", items: ["Contención emocional desde el inicio", "Claridad de foco y objetivos", "Reinvención de la propuesta de valor", "Estrategia de búsqueda personalizada", "Diseño del futuro profesional"] },
    ],
  },
  "sobre-mi": {
    title: "Sobre Lisi González",
    description: "Psicóloga, coach organizacional enfocada en cultura y artista plástica.",
    sections: [
      { title: "Una mirada humana y creativa", items: ["Soy Licenciada en Psicología (UBA). Mi experiencia en clínica, recursos humanos y sostenibilidad me permite comprender a las personas y a los equipos en profundidad."] },
      { title: "Lisi & Co", items: ["Una consultoría creativa que fusiona arte, desarrollo organizacional y gestión humana. Diseña experiencias a medida para personas y equipos."] },
      { title: "Cerca de las personas", items: ["Trabajo con empresas grandes, medianas y pequeñas, siempre cerca de las personas.", "Trabajo con organizaciones de Latinoamérica y España en modalidad online."] },
    ],
  },
  contacto: {
    title: "Hablemos de tu próximo paso",
    description: "Cuéntame qué necesitas. Lisi responde personalmente por WhatsApp o mail.",
    sections: [
      { title: "Una propuesta a medida", items: ["Podemos conversar sobre coaching individual o grupal, talleres, jornadas de integración o transición de carrera.", "Trabajo con organizaciones de Latinoamérica y España en modalidad online."] },
    ],
  },
};
