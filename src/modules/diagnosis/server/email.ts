import { diagnosisFields, isValidEmail, type DiagnosisData } from "../model";
import { DIAGNOSIS_RECIPIENT } from "./policy";

/** Immutable email snapshot: persisted with the receipt so retries are identical. */
export type DiagnosisEmail = {
  from: string;
  to: string;
  subject: string;
  text: string;
  replyTo?: string;
};

const emptyValue = "—";

/**
 * Builds the operator notification. The fixed recipient and the label list come
 * from code, so a visitor can never redirect the message (S2/S4). Reply-to is
 * only set for a validated visitor email.
 */
export function buildDiagnosisEmail(input: {
  fields: DiagnosisData;
  requestId: string;
  receivedAt: Date;
  fromEmail: string;
  to?: string;
}): DiagnosisEmail {
  const { fields, requestId, receivedAt, fromEmail } = input;
  const subject = fields.need ? `Solicitud de reunión inicial — ${fields.need}` : "Solicitud de reunión inicial";
  const answers = diagnosisFields.map(field => `${field.label}: ${fields[field.name] || emptyValue}`);
  const text = [
    "Nueva solicitud de reunión inicial desde el sitio.",
    "",
    ...answers,
    "",
    `Solicitud: ${requestId}`,
    `Recibido: ${receivedAt.toISOString()}`,
    "Consentimiento de privacidad: aceptado",
  ].join("\n");
  const email: DiagnosisEmail = { from: fromEmail, to: input.to ?? DIAGNOSIS_RECIPIENT, subject, text };
  if (fields.email && isValidEmail(fields.email)) email.replyTo = fields.email;
  return email;
}
