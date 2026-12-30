import { Pool } from "pg";
import { validateDiagnosis } from "../model";
import { loadDiagnosisConfig, type DiagnosisConfig } from "./config";
import { buildDiagnosisEmail } from "./email";
import { createResendProvider, diagnosisIdempotencyKey, type EmailProvider } from "./resend";
import {
  DIAGNOSIS_DISPATCH_LEASE_MS,
  DIAGNOSIS_MAX_BODY_BYTES,
  DIAGNOSIS_RATE_LIMIT,
  DIAGNOSIS_RESEND_SAFE_RETRY_MS,
} from "./policy";
import { createPostgresDiagnosisStore, type ClaimOutcome, type DiagnosisStore, type RegisterOutcome } from "./store";

const messages = {
  method: "Método no permitido.",
  forbidden: "No pudimos procesar la solicitud.",
  contentType: "Enviá la solicitud como JSON.",
  tooLarge: "La solicitud es demasiado grande.",
  malformed: "No pudimos leer la solicitud.",
  consent: "Necesitamos tu aceptación de la política de privacidad.",
  invalid: "Revisa los datos de la reunión inicial.",
  conflict: "Ya existe una solicitud con este identificador. Recargá la página para empezar de nuevo.",
  rateLimited: "Recibimos muchas solicitudes seguidas. Intentá nuevamente en unos minutos.",
  storage: "No pudimos guardar tu solicitud. Intentá nuevamente en unos minutos.",
  unavailable: "El formulario de reunión inicial no está disponible en este momento. Escribinos por WhatsApp mientras tanto.",
} as const;

const requestIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type DiagnosisHandlerDependencies = {
  store: DiagnosisStore;
  provider: EmailProvider;
  config: DiagnosisConfig;
  now?: () => Date;
};

function json(body: unknown, status: number, headers: Record<string, string> = {}): Response {
  return Response.json(body, { status, headers: { "cache-control": "no-store", ...headers } });
}

function failure(status: number, message: string, extra: { errors?: Record<string, string>; headers?: Record<string, string> } = {}): Response {
  return json({ ok: false, message, ...(extra.errors ? { errors: extra.errors } : {}) }, status, extra.headers);
}

function success(requestId: string, delivery: "sent" | "pending"): Response {
  return json({ ok: true, requestId, delivery }, delivery === "sent" ? 200 : 202);
}

function originOf(value: string | null): string | null {
  if (!value) return null;
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

/**
 * Route handler factory (S3/S4). Every dependency is injected so the flow can be
 * exercised with real Request/Response objects and deterministic doubles while
 * production wires PostgreSQL and Resend.
 *
 * Order matters: configuration, same-origin, transport, honeypot, consent,
 * validation, durable receipt, then notification. Nothing is stored, counted or
 * sent before all of those gates pass.
 */
export function createDiagnosisHandler({
  store,
  provider,
  config,
  now = () => new Date(),
}: DiagnosisHandlerDependencies): (request: Request) => Promise<Response> {
  const siteOrigin = originOf(config.siteOrigin);

  return async function handleDiagnosisPost(request: Request): Promise<Response> {
    if (request.method !== "POST") return failure(405, messages.method, { headers: { allow: "POST" } });
    const requestOrigin = originOf(request.headers.get("origin")) ?? originOf(request.headers.get("referer"));
    if (!siteOrigin || requestOrigin !== siteOrigin) return failure(403, messages.forbidden);

    const contentType = (request.headers.get("content-type") ?? "").toLowerCase();
    if (!contentType.includes("application/json")) return failure(415, messages.contentType);
    const declaredLength = Number(request.headers.get("content-length") ?? "");
    if (Number.isFinite(declaredLength) && declaredLength > DIAGNOSIS_MAX_BODY_BYTES) {
      return failure(413, messages.tooLarge);
    }

    let raw = "";
    const reader = request.body?.getReader();
    if (!reader) return failure(400, messages.malformed);
    try {
      const decoder = new TextDecoder();
      let bytes = 0;
      while (true) {
        const chunk = await reader.read();
        if (chunk.done) break;
        bytes += chunk.value.byteLength;
        if (bytes > DIAGNOSIS_MAX_BODY_BYTES) {
          await reader.cancel().catch(() => {});
          return failure(413, messages.tooLarge);
        }
        raw += decoder.decode(chunk.value, { stream: true });
      }
      raw += decoder.decode();
    } catch {
      return failure(400, messages.malformed);
    } finally {
      reader.releaseLock();
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return failure(400, messages.malformed);
    }
    if (!isRecord(parsed)) return failure(400, messages.malformed);

    const requestId = typeof parsed.requestId === "string" ? parsed.requestId.trim().toLowerCase() : "";
    if (!requestIdPattern.test(requestId)) return failure(400, messages.malformed);
    if (parsed.consent !== undefined && typeof parsed.consent !== "boolean") return failure(400, messages.malformed);
    if (parsed.website !== undefined && typeof parsed.website !== "string") return failure(400, messages.malformed);
    if (typeof parsed.website === "string" && parsed.website.trim()) return failure(403, messages.forbidden);
    if (parsed.consent !== true) {
      return failure(422, messages.consent, { errors: { consent: "Necesitamos tu aceptación para responder tu consulta." } });
    }

    const validation = validateDiagnosis(parsed.fields);
    if (!validation.ok) return failure(422, messages.invalid, { errors: validation.errors });

    const receivedAt = now();
    const email = buildDiagnosisEmail({ fields: validation.data, requestId, receivedAt, fromEmail: config.fromEmail });

    let registered: RegisterOutcome;
    try {
      registered = await store.register({ requestId, fields: validation.data, email, now: receivedAt });
    } catch {
      return failure(503, messages.storage);
    }
    if (registered.kind === "conflict") return failure(409, messages.conflict);
    if (registered.kind === "rate_limited") {
      return failure(429, messages.rateLimited, {
        headers: { "retry-after": String(Math.ceil(DIAGNOSIS_RATE_LIMIT.windowMs / 1000)) },
      });
    }

    let claim: ClaimOutcome;
    try {
      claim = await store.claimDelivery({
        requestId,
        now: receivedAt,
        safeRetryMs: DIAGNOSIS_RESEND_SAFE_RETRY_MS,
        leaseMs: DIAGNOSIS_DISPATCH_LEASE_MS,
      });
    } catch {
      return success(requestId, "pending");
    }
    if (claim.kind === "sent") return success(requestId, "sent");
    if (claim.kind !== "claimed") return success(requestId, "pending");

    const result = await provider.send({ idempotencyKey: diagnosisIdempotencyKey(requestId), email: claim.email });
    if (!result.ok) {
      try {
        await store.markFailed({ requestId, now: receivedAt, token: claim.token, reason: result.reason });
      } catch {
        /* The receipt is already durable; the operator CLI reconciles it. */
      }
      return success(requestId, "pending");
    }
    try {
      await store.markSent({ requestId, now: receivedAt, token: claim.token });
    } catch {
      // Accepted by the provider but not persisted: report pending so the bounded
      // retry CLI reconciles it with the same idempotency key (no duplicate mail).
      return success(requestId, "pending");
    }
    return success(requestId, "sent");
  };
}

/**
 * Production wiring. Configuration is read per request so a missing setup fails
 * closed with 503 before any database connection is opened. No migration runs at
 * startup (S6); see docs/initial-diagnosis.md.
 */
export function createDiagnosisPostFromEnvironment(
  env: Record<string, string | undefined> = process.env,
): (request: Request) => Promise<Response> {
  let pool: Pool | null = null;
  return async function diagnosisRoute(request: Request): Promise<Response> {
    const config = loadDiagnosisConfig(env);
    if (!config) return failure(503, messages.unavailable);
    if (!pool) pool = new Pool({ connectionString: config.databaseUrl, max: 4, connectionTimeoutMillis: 5000 });
    const store = createPostgresDiagnosisStore(pool);
    const provider = createResendProvider({ apiKey: config.resendApiKey, fetch: (...args) => globalThis.fetch(...args) });
    return createDiagnosisHandler({ store, provider, config })(request);
  };
}
