import "server-only";
import { Pool } from "pg";
import { createAuthentication } from "./auth-config";

let instance: ReturnType<typeof createAuthentication> | undefined;

export function getAuth() {
  if (instance) return instance;
  const { DATABASE_URL, BETTER_AUTH_SECRET, BETTER_AUTH_URL } = process.env;
  if (!DATABASE_URL || !BETTER_AUTH_URL || !BETTER_AUTH_SECRET || BETTER_AUTH_SECRET.length < 32) {
    throw new Error("Configure DATABASE_URL, BETTER_AUTH_URL and BETTER_AUTH_SECRET (at least 32 characters).");
  }
  const url = new URL(BETTER_AUTH_URL);
  if (process.env.NODE_ENV === "production" && url.protocol !== "https:") {
    throw new Error("BETTER_AUTH_URL must use HTTPS in production.");
  }
  instance = createAuthentication({
    pool: new Pool({ connectionString: DATABASE_URL, max: 5, connectionTimeoutMillis: 5000 }),
    baseURL: BETTER_AUTH_URL,
    secret: BETTER_AUTH_SECRET,
    allowedEmails: () => process.env.ADMIN_EMAILS ?? "",
  });
  return instance;
}
