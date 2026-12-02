import { Pool } from "pg";
import { createPostgresDiagnosisStore } from "../src/modules/diagnosis/server/store";
import type { PendingDiagnosis } from "../src/modules/diagnosis/server/store";
import { createResendProvider, diagnosisIdempotencyKey } from "../src/modules/diagnosis/server/resend";
import {
  DIAGNOSIS_DISPATCH_LEASE_MS,
  DIAGNOSIS_PENDING_BATCH_LIMIT,
  DIAGNOSIS_RESEND_SAFE_RETRY_MS,
} from "../src/modules/diagnosis/server/policy";

const help = `Usage: node --import tsx scripts/diagnosis-pending-mail.ts [--apply | --help]
Without --apply, reports pending diagnoses without sending email.
Reads DATABASE_URL, and RESEND_API_KEY with --apply.
`;
const configuration = `Configure DATABASE_URL before running this command.
`;
const applyConfiguration = `Configure DATABASE_URL and RESEND_API_KEY before running --apply.
`;
const dryRunNotice = `Dry run: no email will be sent.
`;

function line(kind: string, item: PendingDiagnosis, extra = ""): string {
  // Operational output only: no name, email, phone or free-text answers.
  return `${kind} ${item.requestId} created=${item.createdAt.toISOString()} attempts=${item.attempts}${extra}
`;
}

async function report(databaseUrl: string, apply: boolean) {
  const pool = new Pool({ connectionString: databaseUrl, connectionTimeoutMillis: 5000 });
  const store = createPostgresDiagnosisStore(pool);
  const provider = createResendProvider({
    apiKey: (process.env.RESEND_API_KEY ?? "").trim(),
    fetch: (...args) => globalThis.fetch(...args),
  });
  const now = new Date();
  let eligible = 0;
  let sent = 0;
  let pending = 0;
  let expired = 0;
  try {
    const items = await store.listPending({ limit: DIAGNOSIS_PENDING_BATCH_LIMIT, now });
    if (!apply) process.stdout.write(dryRunNotice);
    for (const item of items) {
      const age = now.getTime() - item.createdAt.getTime();
      if (age > DIAGNOSIS_RESEND_SAFE_RETRY_MS) {
        expired += 1;
        process.stdout.write(line("expired", item, " reason=beyond-23h-idempotency-window"));
        continue;
      }
      if (!apply) {
        eligible += 1;
        process.stdout.write(line("eligible", item));
        continue;
      }
      const claim = await store.claimDelivery({
        requestId: item.requestId,
        now,
        safeRetryMs: DIAGNOSIS_RESEND_SAFE_RETRY_MS,
        leaseMs: DIAGNOSIS_DISPATCH_LEASE_MS,
      });
      if (claim.kind === "expired") {
        expired += 1;
        process.stdout.write(line("expired", item, " reason=beyond-23h-idempotency-window"));
        continue;
      }
      if (claim.kind !== "claimed") {
        pending += 1;
        process.stdout.write(line("skipped", item, ` reason=${claim.kind}`));
        continue;
      }
      const result = await provider.send({ idempotencyKey: diagnosisIdempotencyKey(item.requestId), email: claim.email });
      if (!result.ok) {
        await store.markFailed({ requestId: item.requestId, now, token: claim.token, reason: result.reason });
        pending += 1;
        process.stdout.write(line("pending", item, ` reason=${result.reason}`));
        continue;
      }
      await store.markSent({ requestId: item.requestId, now, token: claim.token });
      sent += 1;
      process.stdout.write(line("sent", item));
    }
    process.stdout.write(`summary eligible=${eligible} sent=${sent} pending=${pending} expired=${expired}\n`);
  } catch {
    process.stderr.write("Pending diagnosis report failed; verify database access and schema.\n");
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === "--help") {
    process.stdout.write(help);
    return;
  }
  if (args.length > 1 || (args.length === 1 && args[0] !== "--apply")) {
    process.stderr.write(help);
    process.exitCode = 1;
    return;
  }
  const apply = args[0] === "--apply";
  const databaseUrl = (process.env.DATABASE_URL ?? "").trim();
  if (!databaseUrl) {
    process.stderr.write(configuration);
    process.exitCode = 1;
    return;
  }
  if (apply && !(process.env.RESEND_API_KEY ?? "").trim()) {
    process.stderr.write(applyConfiguration);
    process.exitCode = 1;
    return;
  }
  await report(databaseUrl, apply);
}

void main();
