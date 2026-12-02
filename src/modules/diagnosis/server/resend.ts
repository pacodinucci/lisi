import type { DiagnosisEmail } from "./email";
import { RESEND_ENDPOINT } from "./policy";

export type EmailSendResult = { ok: true } | { ok: false; reason: string };

export type EmailProvider = {
  send(input: { idempotencyKey: string; email: DiagnosisEmail }): Promise<EmailSendResult>;
};

/** Stable per request id, so Resend coalesces every retry inside its 24h window. */
export function diagnosisIdempotencyKey(requestId: string): string {
  return `diagnosis-${requestId.trim().toLowerCase()}`;
}

/**
 * Native-fetch Resend client (no SDK, no new dependency). Provider bodies are
 * never echoed: reasons are limited to a status code or a transport marker, so
 * no visitor data reaches logs or responses.
 */
export function createResendProvider(options: { apiKey: string; fetch: typeof fetch }): EmailProvider {
  return {
    async send({ idempotencyKey, email }) {
      const payload: Record<string, unknown> = {
        from: email.from,
        to: [email.to],
        subject: email.subject,
        text: email.text,
      };
      if (email.replyTo) payload.reply_to = email.replyTo;
      try {
        const response = await options.fetch(RESEND_ENDPOINT, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${options.apiKey}`,
            "Content-Type": "application/json",
            "Idempotency-Key": idempotencyKey,
          },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(10000),
        });
        if (response.status >= 200 && response.status < 300) return { ok: true };
        return { ok: false, reason: `provider-status-${response.status}` };
      } catch {
        return { ok: false, reason: "provider-unreachable" };
      }
    },
  };
}
