import { isValidEmail } from "../model";

export type DiagnosisConfig = {
  databaseUrl: string;
  siteOrigin: string;
  resendApiKey: string;
  fromEmail: string;
};

function text(env: Record<string, string | undefined>, name: string): string {
  return (env[name] ?? "").trim();
}

function origin(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (url.username || url.password) return null;
    return url.origin;
  } catch {
    return null;
  }
}

/**
 * Server-only activation gate (S4/S6). Returns null when any required value is
 * missing or unusable so the route can fail closed with 503 before touching the
 * database. Read at request time: no secrets are captured at module load.
 */
export function loadDiagnosisConfig(env: Record<string, string | undefined> = process.env): DiagnosisConfig | null {
  const databaseUrl = text(env, "DATABASE_URL");
  const siteOrigin = origin(text(env, "DIAGNOSIS_SITE_URL"));
  const resendApiKey = text(env, "RESEND_API_KEY");
  const fromEmail = text(env, "DIAGNOSIS_FROM_EMAIL").toLowerCase();
  if (!databaseUrl) return null;
  if (!/^postgres(ql)?:\/\//i.test(databaseUrl)) return null;
  if (!siteOrigin) return null;
  if (!resendApiKey) return null;
  if (!isValidEmail(fromEmail)) return null;
  return { databaseUrl, siteOrigin, resendApiKey, fromEmail };
}
