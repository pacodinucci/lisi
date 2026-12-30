const generalMessage = "Hola Lisi, quisiera conocer más sobre tus servicios.";
const messages: Record<string, string> = {
  coaching: "Hola Lisi, me interesa el coaching. Quisiera agendar una reunión inicial sin costo.",
  talleres: "Hola Lisi, me interesa un taller para mi equipo.",
  eventos: "Hola Lisi, me interesa una jornada de integración para mi equipo.",
  "propuesta-evento": "Hola Lisi, quisiera solicitar una propuesta para mi evento.",
  "transicion-de-carrera": "Hola Lisi, me interesa el proceso de transición de carrera.",
};

export function whatsappHref(context = "inicio") {
  const message = Object.hasOwn(messages, context) ? messages[context] : generalMessage;
  return `https://wa.me/5491130745282?text=${encodeURIComponent(message)}`;
}

/** Only Google's public booking links are accepted; no OAuth credentials are needed. */
export function googleBookingHref(value?: string): string | null {
  if (!value?.trim()) return null;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
    const valid = url.hostname === "calendar.google.com"
      ? /^\/calendar\/appointments\/schedules\/[^/]+\/?$/.test(url.pathname)
      : url.hostname === "calendar.app.google" && /^\/[^/]+\/?$/.test(url.pathname);
    return valid ? url.href : null;
  } catch {
    return null;
  }
}
