import "server-only";
import { headers } from "next/headers";
import { getAuth } from "./auth";
import { isAuthorizedEmail } from "./auth-config";

export async function getAdminAccess() {
  const requestHeaders = await headers();
  if (!requestHeaders.get("cookie")) return "anonymous" as const;
  try {
    // Validate against the database, not just the presence of a cookie.
    const session = await getAuth().api.getSession({ headers: requestHeaders });
    if (!session) return "anonymous" as const;
    return isAuthorizedEmail(session.user.email, process.env.ADMIN_EMAILS ?? "") ? "authorized" as const : "denied" as const;
  } catch {
    return "unavailable" as const;
  }
}
