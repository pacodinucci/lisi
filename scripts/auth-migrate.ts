import { Pool } from "pg";
import { getMigrations } from "better-auth/db/migration";
import { createAuthentication } from "../src/lib/auth-config";

const help = "Usage: npm run auth:migrate -- [--apply | --help]\nWithout --apply, prints the SQL plan without changing the database.\nReads DATABASE_URL, BETTER_AUTH_URL, BETTER_AUTH_SECRET and ADMIN_EMAILS.\n";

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
  const { DATABASE_URL, BETTER_AUTH_URL, BETTER_AUTH_SECRET } = process.env;
  if (!DATABASE_URL || !BETTER_AUTH_URL || !BETTER_AUTH_SECRET || BETTER_AUTH_SECRET.length < 32) {
    process.stderr.write("Configure DATABASE_URL, BETTER_AUTH_URL and BETTER_AUTH_SECRET (at least 32 characters).\n");
    process.exitCode = 1;
    return;
  }
  const pool = new Pool({ connectionString: DATABASE_URL, connectionTimeoutMillis: 5000 });
  try {
    const auth = createAuthentication({ pool, baseURL: BETTER_AUTH_URL, secret: BETTER_AUTH_SECRET, allowedEmails: () => process.env.ADMIN_EMAILS ?? "" });
    const migration = await getMigrations(auth.options);
    if (migration.schemaProblems.length || migration.unsafeChanges.length) {
      throw new Error("Unsafe migration plan");
    }
    if (args[0] === "--apply") {
      await migration.runMigrations();
      process.stdout.write("Authentication migrations applied.\n");
    } else {
      const sql = await migration.compileMigrations();
      process.stdout.write(sql ? `${sql}\n` : "Authentication schema is up to date.\n");
    }
  } catch {
    process.stderr.write("Authentication migration failed; verify database access and schema.\n");
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

void main();
