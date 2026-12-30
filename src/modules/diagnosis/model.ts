import { z } from "zod";

/**
 * Shared initial-diagnosis contract (S1, S3).
 *
 * This module is isomorphic: the public form, the API route and the tests all
 * consume the same field descriptors and validation, so browser and server
 * rules cannot drift apart.
 */

export type DiagnosisFieldName =
  | "name"
  | "organization"
  | "role"
  | "location"
  | "email"
  | "whatsapp"
  | "need"
  | "teamSize"
  | "challenge"
  | "expectedResult"
  | "modality"
  | "referral";

/** Every normalized diagnostic value is a string; empty string means "not answered". */
export type DiagnosisData = Record<DiagnosisFieldName, string>;

export type DiagnosisFieldType = "text" | "email" | "tel" | "textarea" | "select";

export type DiagnosisField = {
  name: DiagnosisFieldName;
  label: string;
  type: DiagnosisFieldType;
  options?: readonly string[];
  required?: boolean;
  maxLength: number;
};

/** Request envelope accepted by `POST /api/diagnosis`. */
export type DiagnosisPayload = {
  requestId: string;
  fields: DiagnosisData;
  consent: true;
  website: "";
};

export type DiagnosisValidation =
  | { ok: true; data: DiagnosisData }
  | { ok: false; errors: Record<string, string> };

/** S1: "¿Qué necesitas? (Coaching individual / ... / Todavía no lo sé)". */
export const needOptions = [
  "Coaching individual",
  "Coaching grupal",
  "Taller",
  "Evento de integración",
  "Transición de carrera",
  "Todavía no lo sé",
] as const;

/** S1: "Modalidad (presencial / online / indistinto)". Empty is allowed. */
export const modalityOptions = ["presencial", "online", "indistinto"] as const;

export const diagnosisFields: readonly DiagnosisField[] = [
  { name: "name", label: "Nombre y apellido", type: "text", required: true, maxLength: 120 },
  { name: "organization", label: "Empresa u organización", type: "text", required: false, maxLength: 160 },
  { name: "role", label: "Cargo", type: "text", required: false, maxLength: 120 },
  { name: "location", label: "País y ciudad", type: "text", required: true, maxLength: 120 },
  { name: "email", label: "Mail", type: "email", required: false, maxLength: 254 },
  { name: "whatsapp", label: "WhatsApp", type: "tel", required: true, maxLength: 32 },
  { name: "need", label: "¿Qué necesitas?", type: "select", options: needOptions, required: true, maxLength: 60 },
  { name: "teamSize", label: "Tamaño del equipo (si aplica)", type: "text", required: false, maxLength: 60 },
  { name: "challenge", label: "¿Cuál es el desafío a abordar?", type: "textarea", required: false, maxLength: 2000 },
  { name: "expectedResult", label: "¿Qué resultado se espera lograr?", type: "textarea", required: false, maxLength: 2000 },
  { name: "modality", label: "Modalidad", type: "select", options: modalityOptions, required: false, maxLength: 20 },
  { name: "referral", label: "¿Cómo conociste a Lisi & Co?", type: "text", required: false, maxLength: 200 },
];

const requiredMessage = "Este campo es obligatorio.";
const invalidMessage = "Este campo no es válido.";
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const whatsappPattern = /^\+[1-9]\d+$/;
const maxEmailLength = 254;
const minWhatsappDigits = 6;
const maxWhatsappDigits = 15;
const multilineFields = new Set<DiagnosisFieldName>(["challenge", "expectedResult"]);

export function emptyDiagnosisData(): DiagnosisData {
  return Object.fromEntries(diagnosisFields.map(field => [field.name, ""])) as DiagnosisData;
}

/** True only for a plausible single mailbox address that is safe to use as reply-to. */
export function isValidEmail(value: string): boolean {
  const trimmed = value.trim();
  return trimmed.length > 0 && trimmed.length <= maxEmailLength && !trimmed.includes("..") && emailPattern.test(trimmed);
}

/** Accepts international numbers written with spaces, dots, dashes and parentheses. */
export function normalizeWhatsapp(value: string): string {
  return value.trim().replace(/[\s()\-.]/g, "");
}

export function isValidWhatsapp(value: string): boolean {
  const normalized = normalizeWhatsapp(value);
  if (!whatsappPattern.test(normalized)) return false;
  const digits = normalized.startsWith("+") ? normalized.slice(1) : normalized;
  return digits.length >= minWhatsappDigits && digits.length <= maxWhatsappDigits && !/^0+$/.test(digits);
}

function normalizeText(value: string, multiline: boolean): string {
  const unified = value.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");
  if (multiline) return unified.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  return unified.replace(/\s+/g, " ").trim();
}

function matchOption(value: string, options: readonly string[]): string | null {
  const candidate = value.replace(/\s+/g, " ").trim().toLowerCase();
  return options.find(option => option.toLowerCase() === candidate) ?? null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

/**
 * Validates and normalizes submitted answers. Unknown keys are ignored and the
 * input object is never mutated. Errors are static messages: visitor values are
 * never echoed back (S3: no PII in responses or logs).
 */
function validateFields(input: unknown): DiagnosisValidation {
  if (!isRecord(input)) return { ok: false, errors: { form: "No pudimos leer las respuestas de la reunión inicial." } };
  const errors: Record<string, string> = {};
  const data = emptyDiagnosisData();

  for (const field of diagnosisFields) {
    const raw = input[field.name];
    if (raw !== undefined && raw !== null && typeof raw !== "string") {
      errors[field.name] = invalidMessage;
      continue;
    }
    const multiline = multilineFields.has(field.name);
    let value = typeof raw === "string" ? normalizeText(raw, multiline) : "";
    if (value.length > field.maxLength) {
      errors[field.name] = `Usa como máximo ${field.maxLength} caracteres.`;
      continue;
    }
    if (field.name === "email" && value) {
      if (!isValidEmail(value)) {
        errors.email = "Ingresa un mail válido.";
        continue;
      }
      value = value.toLowerCase();
    }
    if (field.name === "whatsapp" && value) {
      if (!isValidWhatsapp(value)) {
        errors.whatsapp = "Ingresa un WhatsApp válido, con código de país.";
        continue;
      }
      value = normalizeWhatsapp(value);
    }
    if (field.name === "need" || field.name === "modality") {
      if (!value) {
        if (field.required) errors.need = "Elige una opción.";
        data[field.name] = "";
        continue;
      }
      const matched = matchOption(value, field.options ?? []);
      if (!matched) {
        errors[field.name] = field.name === "modality"
          ? "Elige presencial, online o indistinto."
          : "Elige una de las opciones disponibles.";
        continue;
      }
      value = matched;
    } else if (field.required && !value) {
      errors[field.name] = requiredMessage;
      continue;
    }
    data[field.name] = value;
  }

  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, data };
}

/** Shared Zod boundary: preserves normalization and static, field-scoped errors. */
export const diagnosisSchema = z.unknown().transform((input, context): DiagnosisData => {
  const result = validateFields(input);
  if (result.ok) return result.data;
  for (const [name, message] of Object.entries(result.errors)) {
    context.addIssue({ code: "custom", path: [name], message });
  }
  return z.NEVER;
});

export function validateDiagnosis(input: unknown): DiagnosisValidation {
  const result = diagnosisSchema.safeParse(input);
  if (result.success) return { ok: true, data: result.data };
  return { ok: false, errors: Object.fromEntries(result.error.issues.map(issue => [String(issue.path[0] ?? "form"), issue.message])) };
}
