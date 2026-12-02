import { createDiagnosisPostFromEnvironment } from "@/modules/diagnosis/server/handler";

// POST handlers execute per request; Cache Components removes the old dynamic export.
const post = createDiagnosisPostFromEnvironment();

/**
 * POST /api/diagnosis — the only public surface for initial diagnoses.
 * There is intentionally no GET/read/list handler (S4).
 */
export function POST(request: Request): Promise<Response> {
  return post(request);
}
