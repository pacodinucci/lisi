import { diagnosisFields, type DiagnosisData } from "./model";

export function diagnosisWhatsAppHref(fields: DiagnosisData) {
  const summary = ["Hola Lisi, te comparto mi solicitud de reunión inicial sin costo.", "", ...diagnosisFields.map(field => `${field.label}: ${fields[field.name] || "No indicado"}`)].join("\n");
  return `https://wa.me/5491130745282?text=${encodeURIComponent(summary)}`;
}
