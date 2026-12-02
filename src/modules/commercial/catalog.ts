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
  sections: { title: string; items: string[]; ordered?: boolean }[];
  related?: { href: string; label: string };
};

export const commercialPages: Record<string, CommercialPage> = {
  coaching: {
    title: "Coaching con mirada de psicóloga organizacional",
    description: "Procesos individuales y grupales, con objetivos claros y foco en resultados.",
    sections: [
      { title: "No es cualquier coaching", items: ["Combina psicología organizacional, conocimiento de la cultura de cada empresa y trabajo por metas concretas."] },
      { title: "Modalidades", items: ["Coaching uno a uno para líderes, mandos medios y profesionales.", "Coaching grupal para equipos que necesitan alinear objetivos."] },
      { title: "El proceso", ordered: true, items: ["Diagnóstico inicial.", "Definición de objetivos y metas.", "Sesiones de trabajo.", "Seguimiento y resultados."] },
      { title: "Para quién es", items: ["Líderes que quieren crecer, equipos en transición y organizaciones que buscan resultados con foco en las personas."] },
      { title: "Por qué conmigo", items: ["Soy Licenciada en Psicología (UBA), con experiencia en clínica, recursos humanos y sostenibilidad."] },
    ],
  },
  talleres: {
    title: "Talleres de habilidades blandas para equipos y líderes",
    description: "Diseñados según la cultura de cada empresa. Nunca enlatados.",
    sections: [
      { title: "Temas que podemos trabajar", items: ["Comunicación efectiva", "Escucha activa", "Feedback que construye", "Reuniones que funcionan", "Liderazgo según la cultura de cada organización", "Trabajo en equipo"] },
      { title: "Cómo trabajo", items: ["Dinámicas participativas, incluida la pintura colaborativa, adaptadas a cada equipo.", "Cada taller se diseña según la cultura y las necesidades de la organización."] },
      { title: "¿Quieres un taller para tu equipo?", items: ["Conversemos sobre el desafío que necesita abordar tu organización."] },
    ],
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
