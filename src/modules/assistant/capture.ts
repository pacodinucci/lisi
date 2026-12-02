import { diagnosisFields, emptyDiagnosisData, needOptions, validateDiagnosis, type DiagnosisData } from "@/modules/diagnosis/model";
import { readReceipt, type DiagnosisReceipt } from "@/modules/diagnosis/form-state";

export type BriefInput = { name: string; organization: string; country: string; need: string; email: string; whatsapp: string };
type BriefField = { name: keyof BriefInput; label: string; type: string; required: boolean; maxLength: number; options?: readonly string[] };

export const briefFields: readonly BriefField[] = [
  { name: "name", label: "Nombre y apellido", type: "text", required: true, maxLength: 120 },
  { name: "organization", label: "Empresa u organización", type: "text", required: false, maxLength: 160 },
  { name: "country", label: "País", type: "text", required: true, maxLength: 120 },
  { name: "need", label: "¿Qué necesitas?", type: "select", required: true, maxLength: 60, options: needOptions },
  { name: "email", label: "Mail", type: "email", required: false, maxLength: 254 },
  { name: "whatsapp", label: "WhatsApp", type: "tel", required: false, maxLength: 32 },
];

type Validation = { ok: true; data: DiagnosisData } | { ok: false; errors: Record<string, string> };
const failed = "No pudimos confirmar la recepción. Conservamos tus datos para que puedas reintentar o contactar a Lisi por WhatsApp.";
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function briefErrors(errors: Record<string, string>) {
  return Object.fromEntries(Object.entries(errors).map(([key, value]) => [key === "location" ? "country" : key, value]));
}

export function prepareBriefDiagnosis(input: unknown): Validation {
  if (!input || typeof input !== "object" || Array.isArray(input)) return { ok: false, errors: { form: "No pudimos leer los datos de la consulta." } };
  const source = input as Record<string, unknown>;
  const fields: Record<string, unknown> = { ...emptyDiagnosisData() };
  for (const field of briefFields) fields[field.name === "country" ? "location" : field.name] = source[field.name] ?? "";
  const result = validateDiagnosis(fields);
  return result.ok ? result : { ok: false, errors: briefErrors(result.errors) };
}

type Submission = { fields: DiagnosisData; requestId: string; consent: boolean; website?: string };
type SubmissionResult = { ok: true; receipt: DiagnosisReceipt } | { ok: false; message: string; errors?: Record<string, string> };

/** Only an explicit reviewed submission invokes this function. No top-level requests. */
export async function sendBriefDiagnosis(input: Submission, fetcher: typeof fetch = globalThis.fetch): Promise<SubmissionResult> {
  if (typeof input.requestId !== "string" || !uuid.test(input.requestId) || input.consent !== true || (input.website ?? "") !== "") return { ok: false, message: failed };
  const validation = validateDiagnosis(input.fields);
  if (!validation.ok) return { ok: false, message: "Revisa los campos indicados. Tu consulta todavía no se envió.", errors: briefErrors(validation.errors) };
  const requestId = input.requestId.toLowerCase();
  try {
    const response = await fetcher("/api/diagnosis", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
      body: JSON.stringify({ requestId, fields: validation.data, consent: true, website: "" }),
      signal: AbortSignal.timeout(20000),
    });
    const body: unknown = await response.json();
    const receipt = readReceipt(response.status, body, requestId);
    if (receipt) return { ok: true, receipt };
    if (response.status === 422) {
      // Do not echo arbitrary server text or visitor values into messages/field errors.
      const errors = Object.fromEntries(diagnosisFields.filter(field => field.required).map(field => [field.name === "location" ? "country" : field.name, "Revisa este dato antes de reintentar."]));
      return { ok: false, message: "Revisa los datos de tu consulta antes de volver a enviarla.", errors };
    }
    return { ok: false, message: response.status === 429
      ? "Recibimos muchas consultas en este momento. Intenta más tarde o escribe a Lisi por WhatsApp."
      : response.status === 503
        ? "El formulario no está disponible en este momento. Puedes reintentar o escribir a Lisi por WhatsApp."
        : failed };
  } catch {
    return { ok: false, message: failed };
  }
}
