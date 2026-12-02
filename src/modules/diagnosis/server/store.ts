import { createHash, randomUUID } from "node:crypto";
import type { Pool, PoolClient } from "pg";
import { diagnosisFields, type DiagnosisData } from "../model";
import type { DiagnosisEmail } from "./email";
import { DIAGNOSIS_RATE_LIMIT, DIAGNOSIS_RESEND_SAFE_RETRY_MS } from "./policy";

/**
 * S6: additive, explicit DDL. It is never executed at application startup; the
 * operational CLI prints this plan by default and only applies it with --apply.
 * No public read access is created and no existing table is altered.
 */
export const diagnosisSchemaStatements: readonly string[] = [
  `create table if not exists diagnosis_requests (
  request_id uuid primary key,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  payload jsonb not null,
  payload_digest text not null,
  email_snapshot jsonb not null,
  delivery_status text not null default 'pending',
  attempts integer not null default 0,
  last_attempt_at timestamptz,
  sent_at timestamptz,
  last_error text,
  dispatch_token text,
  dispatch_started_at timestamptz,
  constraint diagnosis_requests_delivery_status check (delivery_status in ('pending', 'sent'))
)`,
  `create index if not exists diagnosis_requests_pending_idx on diagnosis_requests (created_at) where delivery_status = 'pending'`,
  `create table if not exists diagnosis_rate_limits (
  window_start timestamptz primary key,
  request_count integer not null,
  constraint diagnosis_rate_limits_count check (request_count >= 0)
)`,
];

export function diagnosisSchemaSql(): string {
  return `${diagnosisSchemaStatements.join(";\n\n")};\n`;
}

export type DeliveryStatus = "pending" | "sent";

export type RegisterOutcome =
  | { kind: "created" }
  | { kind: "duplicate"; delivery: DeliveryStatus; createdAt: Date }
  | { kind: "conflict" }
  | { kind: "rate_limited" };

export type ClaimOutcome =
  | { kind: "claimed"; token: string; email: DiagnosisEmail }
  | { kind: "sent" }
  | { kind: "busy" }
  | { kind: "expired" }
  | { kind: "missing" };

/** Injected seam: public Request/Response tests use doubles, production uses PostgreSQL. */
export type DiagnosisStore = {
  register(input: { requestId: string; fields: DiagnosisData; email: DiagnosisEmail; now: Date }): Promise<RegisterOutcome>;
  claimDelivery(input: { requestId: string; now: Date; safeRetryMs: number; leaseMs: number }): Promise<ClaimOutcome>;
  markSent(input: { requestId: string; now: Date; token: string }): Promise<void>;
  markFailed(input: { requestId: string; now: Date; token: string; reason: string }): Promise<void>;
};

export type PendingDiagnosis = {
  requestId: string;
  createdAt: Date;
  attempts: number;
  lastAttemptAt: Date | null;
  dispatchStartedAt: Date | null;
  email: DiagnosisEmail;
};

export type PostgresDiagnosisStore = DiagnosisStore & {
  listPending(input: { limit: number; now?: Date }): Promise<PendingDiagnosis[]>;
};

/**
 * Canonical digest of the normalized answers. Empty organization/role answers
 * normalize to "" and keep the same digest, so an identical retry is idempotent
 * while a changed answer under the same UUID becomes a 409 conflict.
 */
export function diagnosisDigest(fields: DiagnosisData): string {
  const canonical = diagnosisFields.map(field => [field.name, fields[field.name] ?? ""]);
  return createHash("sha256").update(JSON.stringify(canonical)).digest("hex");
}

function canonicalPayload(fields: DiagnosisData): string {
  return JSON.stringify(Object.fromEntries(diagnosisFields.map(field => [field.name, fields[field.name] ?? ""])));
}

async function rollback(client: PoolClient): Promise<void> {
  try {
    await client.query("rollback");
  } catch {
    /* The transaction is already closed; the original failure is what matters. */
  }
}

export function createPostgresDiagnosisStore(
  pool: Pool,
  options: { rateLimit?: { windowMs: number; max: number } } = {},
): PostgresDiagnosisStore {
  const rateLimit = options.rateLimit ?? DIAGNOSIS_RATE_LIMIT;

  return {
    async register({ requestId, fields, email, now }) {
      const payload = canonicalPayload(fields);
      const digest = diagnosisDigest(fields);
      const snapshot = JSON.stringify(email);
      const client = await pool.connect();
      try {
        await client.query("begin");
        const existing = await client.query<{ payload_digest: string; delivery_status: DeliveryStatus; created_at: Date }>(
          "select payload_digest, delivery_status, created_at from diagnosis_requests where request_id = $1 for update",
          [requestId],
        );
        if (existing.rowCount) {
          await client.query("commit");
          const row = existing.rows[0];
          return row.payload_digest === digest
            ? { kind: "duplicate", delivery: row.delivery_status, createdAt: row.created_at }
            : { kind: "conflict" };
        }
        const windowStart = new Date(Math.floor(now.getTime() / rateLimit.windowMs) * rateLimit.windowMs);
        const limited = await client.query<{ request_count: number }>(
          `insert into diagnosis_rate_limits (window_start, request_count) values ($1, 1)
           on conflict (window_start) do update
             set request_count = diagnosis_rate_limits.request_count + 1
             where diagnosis_rate_limits.request_count < $2
           returning request_count`,
          [windowStart, rateLimit.max],
        );
        if (!limited.rowCount) {
          await client.query("rollback");
          return { kind: "rate_limited" };
        }
        const inserted = await client.query(
          `insert into diagnosis_requests (request_id, created_at, updated_at, payload, payload_digest, email_snapshot, delivery_status)
           values ($1, $2, $2, $3, $4, $5, 'pending')
           on conflict (request_id) do nothing
           returning request_id`,
          [requestId, now, payload, digest, snapshot],
        );
        if (inserted.rowCount) {
          await client.query("commit");
          return { kind: "created" };
        }
        // A concurrent identical UUID won the insert: this attempt must not count.
        await client.query("rollback");
        const raced = await client.query<{ payload_digest: string; delivery_status: DeliveryStatus; created_at: Date }>(
          "select payload_digest, delivery_status, created_at from diagnosis_requests where request_id = $1",
          [requestId],
        );
        if (!raced.rowCount) return { kind: "rate_limited" };
        const row = raced.rows[0];
        return row.payload_digest === digest
          ? { kind: "duplicate", delivery: row.delivery_status, createdAt: row.created_at }
          : { kind: "conflict" };
      } catch (error) {
        await rollback(client);
        throw error;
      } finally {
        client.release();
      }
    },

    async claimDelivery({ requestId, now, safeRetryMs, leaseMs }) {
      const token = randomUUID();
      const leaseCutoff = new Date(now.getTime() - leaseMs);
      const expiredBefore = new Date(now.getTime() - safeRetryMs);
      const claimed = await pool.query<{ email_snapshot: DiagnosisEmail }>(
        `update diagnosis_requests
            set dispatch_token = $3, dispatch_started_at = $2, updated_at = $2
          where request_id = $1
            and delivery_status = 'pending'
            and created_at >= $4
            and (dispatch_started_at is null or dispatch_started_at <= $5)
          returning email_snapshot`,
        [requestId, now, token, expiredBefore, leaseCutoff],
      );
      if (claimed.rowCount) return { kind: "claimed", token, email: claimed.rows[0].email_snapshot };
      const state = await pool.query<{ delivery_status: DeliveryStatus; created_at: Date }>(
        "select delivery_status, created_at from diagnosis_requests where request_id = $1",
        [requestId],
      );
      if (!state.rowCount) return { kind: "missing" };
      const row = state.rows[0];
      if (row.delivery_status === "sent") return { kind: "sent" };
      if (row.created_at.getTime() < expiredBefore.getTime()) return { kind: "expired" };
      return { kind: "busy" };
    },

    async markSent({ requestId, now, token }) {
      await pool.query(
        `update diagnosis_requests
            set delivery_status = 'sent', sent_at = $2, updated_at = $2, attempts = attempts + 1,
                last_attempt_at = $2, last_error = null, dispatch_token = null, dispatch_started_at = null
          where request_id = $1 and dispatch_token = $3`,
        [requestId, now, token],
      );
    },

    async markFailed({ requestId, now, token, reason }) {
      await pool.query(
        `update diagnosis_requests
            set attempts = attempts + 1, last_attempt_at = $2, last_error = $4, updated_at = $2,
                dispatch_token = null, dispatch_started_at = null
          where request_id = $1 and dispatch_token = $3`,
        [requestId, now, token, reason],
      );
    },

    async listPending({ limit, now = new Date() }) {
      const retryCutoff = new Date(now.getTime() - DIAGNOSIS_RESEND_SAFE_RETRY_MS);
      const rows = await pool.query(
        `select request_id, created_at, attempts, last_attempt_at, dispatch_started_at, email_snapshot
           from diagnosis_requests
          where delivery_status = 'pending'
          order by (created_at >= $2) desc, created_at asc
          limit $1`,
        [limit, retryCutoff],
      );
      return rows.rows.map(row => ({
        requestId: row.request_id,
        createdAt: row.created_at,
        attempts: row.attempts,
        lastAttemptAt: row.last_attempt_at,
        dispatchStartedAt: row.dispatch_started_at,
        email: row.email_snapshot,
      }));
    },
  };
}
