import { Pool } from "pg";
import { diagnosisSchemaSql, diagnosisSchemaStatements } from "../src/modules/diagnosis/server/store";

const help = "Usage: node --import tsx scripts/diagnosis-schema.ts [--apply | --help]\nWithout --apply, prints the additive SQL plan without changing the database.\nReads DATABASE_URL only when --apply is used.\n";
const configuration = "Configure DATABASE_URL before running this command.\n";

async function apply(databaseUrl: string) {
  const pool = new Pool({ connectionString: databaseUrl, connectionTimeoutMillis: 5000 });
  try {
    const client = await pool.connect();
    try {
      await client.query("begin");
      for (const statement of diagnosisSchemaStatements) await client.query(statement);
      await client.query("commit");
    } catch (error) {
      try {
        await client.query("rollback");
      } catch {
        /* The transaction is already closed. */
      }
      throw error;
    } finally {
      client.release();
    }
    process.stdout.write("Diagnosis schema applied.\n");
  } catch {
    process.stderr.write("Diagnosis schema could not be applied; verify database access and permissions.\n");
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
  if (args[0] !== "--apply") {
    // Read-only by default: no connection, no configuration required.
    process.stdout.write(diagnosisSchemaSql());
    return;
  }
  const databaseUrl = (process.env.DATABASE_URL ?? "").trim();
  if (!databaseUrl) {
    process.stderr.write(configuration);
    process.exitCode = 1;
    return;
  }
  await apply(databaseUrl);
}

void main();
