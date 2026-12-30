import { z } from "zod";
import { diagnosisSchema, diagnosisFields, type DiagnosisFieldName, normalizeWhatsapp } from "./model";

/** Common destinations plus an explicit custom-prefix path; never infer country from location. */
export const callingCountries = [
  ["AR", "Argentina", "+54"], ["BO", "Bolivia", "+591"],
  ["BR", "Brasil", "+55"], ["CL", "Chile", "+56"],
  ["CO", "Colombia", "+57"], ["CR", "Costa Rica", "+506"],
  ["CU", "Cuba", "+53"], ["EC", "Ecuador", "+593"],
  ["SV", "El Salvador", "+503"], ["ES", "España", "+34"],
  ["US", "Estados Unidos / Canadá", "+1"], ["GT", "Guatemala", "+502"],
  ["HN", "Honduras", "+504"], ["MX", "México", "+52"],
  ["NI", "Nicaragua", "+505"], ["PA", "Panamá", "+507"],
  ["PY", "Paraguay", "+595"], ["PE", "Perú", "+51"],
  ["PR", "Puerto Rico", "+1"], ["DO", "República Dominicana", "+1"],
  ["UY", "Uruguay", "+598"], ["VE", "Venezuela", "+58"],
] as const;

const fieldShape = Object.fromEntries(diagnosisFields.map(field => [field.name, z.string()])) as Record<DiagnosisFieldName, z.ZodString>;

export const meetingFormSchema = z.object(fieldShape).omit({ whatsapp: true }).extend({
  callingCountry: z.string(),
  customCallingCode: z.string(),
  whatsappNumber: z.string(),
  consent: z.boolean(),
  website: z.string(),
}).transform((input, context) => {
  const { callingCountry, customCallingCode, whatsappNumber, consent, website, ...fields } = input;
  if (!consent) context.addIssue({ code: "custom", path: ["consent"], message: "Confirma que leíste cómo se usarán tus datos." });
  const prefix = callingCountry === "other" ? customCallingCode.trim() : callingCountries.find(country => country[0] === callingCountry)?.[2];
  if (!prefix || !/^\+[1-9]\d{0,2}$/.test(prefix)) {
    context.addIssue({ code: "custom", path: [callingCountry === "other" ? "customCallingCode" : "callingCountry"], message: "Selecciona un país o indica un prefijo válido, como +34." });
  }
  const number = normalizeWhatsapp(whatsappNumber);
  // The prefix is a separate control: reject pasted full numbers instead of silently duplicating it.
  if (!/^\d+$/.test(number) || number.startsWith("0")) {
    context.addIssue({ code: "custom", path: ["whatsappNumber"], message: "Ingresa el número sin código de país ni cero inicial." });
  }
  const result = diagnosisSchema.safeParse({ ...fields, whatsapp: `${prefix ?? ""}${number}` });
  if (!result.success) {
    for (const issue of result.error.issues) {
      context.addIssue({ code: "custom", path: issue.path[0] === "whatsapp" ? ["whatsappNumber"] : issue.path, message: issue.message });
    }
    return z.NEVER;
  }
  return { fields: result.data, consent, website };
});

export type MeetingFormInput = z.input<typeof meetingFormSchema>;
export type MeetingFormOutput = z.output<typeof meetingFormSchema>;

export function emptyMeetingForm(): MeetingFormInput {
  const fields = Object.fromEntries(diagnosisFields.filter(field => field.name !== "whatsapp").map(field => [field.name, ""])) as Omit<Record<DiagnosisFieldName, string>, "whatsapp">;
  return { ...fields, callingCountry: "", customCallingCode: "", whatsappNumber: "", consent: false, website: "" };
}
