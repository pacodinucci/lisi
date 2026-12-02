import type { DiagnosisData } from "./model";

export type RequestIdentity = { requestId: string; fingerprint: string };
export type DiagnosisReceipt = { requestId: string; delivery: "sent" | "pending" };

export function identifyRequest(previous: RequestIdentity | null, fields: DiagnosisData, generate: () => string = () => crypto.randomUUID()): RequestIdentity {
  const fingerprint = JSON.stringify(fields);
  return previous?.fingerprint === fingerprint ? previous : { requestId: generate(), fingerprint };
}

export function readReceipt(status: number, body: unknown, requestId: string): DiagnosisReceipt | null {
  if (status < 200 || status >= 300 || !body || typeof body !== "object") return null;
  const result = body as Record<string, unknown>;
  if (result.ok !== true || result.requestId !== requestId || (result.delivery !== "sent" && result.delivery !== "pending")) return null;
  return { requestId, delivery: result.delivery };
}
