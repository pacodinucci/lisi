import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import type { Pool } from "pg";

export function isAuthorizedEmail(email: string, configuredEmails: string): boolean {
  const normalized = email.trim().toLowerCase();
  return normalized.length > 0 && configuredEmails.split(",").some(value => value.trim().toLowerCase() === normalized);
}

export function createAuthentication(config: {
  pool: Pool;
  secret: string;
  baseURL: string;
  allowedEmails: () => string;
}) {
  return betterAuth({
    appName: "Lisi & Co",
    database: config.pool,
    secret: config.secret,
    baseURL: config.baseURL,
    trustedOrigins: [new URL(config.baseURL).origin],
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      autoSignIn: true,
    },
    session: {
      expiresIn: 7 * 24 * 60 * 60,
      updateAge: 24 * 60 * 60,
      cookieCache: { enabled: false },
    },
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 100,
      customRules: {
        "/sign-in/email": { window: 60, max: 10 },
        "/sign-up/email": { window: 60, max: 5 },
      },
    },
    // No client-supplied IP header is trusted. Until a deployment proxy is
    // configured, auth requests share conservative endpoint-wide limits.
    advanced: { ipAddress: { ipAddressHeaders: [] } },
    hooks: {
      before: createAuthMiddleware(async ctx => {
        if (ctx.path !== "/sign-up/email" && ctx.path !== "/sign-in/email") return;
        const email = typeof ctx.body?.email === "string" ? ctx.body.email.trim().toLowerCase() : "";
        if (!isAuthorizedEmail(email, config.allowedEmails())) {
          if (ctx.path === "/sign-in/email") {
            throw new APIError("UNAUTHORIZED", { message: "Invalid email or password" });
          }
          throw new APIError("FORBIDDEN", { message: "Registration is not available for these details" });
        }
        if (ctx.path === "/sign-up/email" && (typeof ctx.body?.name !== "string" || !ctx.body.name.trim())) {
          throw new APIError("BAD_REQUEST", { message: "Name is required" });
        }
        return { context: { body: { ...ctx.body, email, ...(ctx.path === "/sign-up/email" ? { name: ctx.body.name.trim() } : {}) } } };
      }),
    },
  });
}
