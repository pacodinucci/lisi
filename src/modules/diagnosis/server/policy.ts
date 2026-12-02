/** Provider and abuse-protection policy for the initial-diagnosis flow. */

/** S2/S4: the recipient is fixed in code, never configurable from the client. */
export const DIAGNOSIS_RECIPIENT = "lisigonzalez59@gmail.com";

/**
 * Conservative global window (S4: "global conservative limit"). Visitor IPs are
 * not trusted, so every new validated request shares one server-side bucket.
 */
export const DIAGNOSIS_RATE_LIMIT = { windowMs: 10 * 60 * 1000, max: 20 } as const;

/**
 * Resend keeps an idempotency key for 24h. Automatic retries stop one hour
 * earlier so a retried request can never create duplicate mail.
 */
export const DIAGNOSIS_RESEND_SAFE_RETRY_MS = 23 * 60 * 60 * 1000;

/** A dispatch claim is a lease; another request may retake it after this window. */
export const DIAGNOSIS_DISPATCH_LEASE_MS = 2 * 60 * 1000;

export const DIAGNOSIS_MAX_BODY_BYTES = 16 * 1024;

/** Bounded batch for the operational pending-mail CLI. */
export const DIAGNOSIS_PENDING_BATCH_LIMIT = 25;

export const RESEND_ENDPOINT = "https://api.resend.com/emails";
