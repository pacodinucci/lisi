import { toNextJsHandler } from "better-auth/next-js";
import { getAuth } from "@/lib/auth";

async function handle(request: Request) {
  try {
    const handlers = toNextJsHandler(getAuth());
    return request.method === "GET" ? await handlers.GET(request) : await handlers.POST(request);
  } catch {
    return Response.json({ message: "El servicio de acceso no está disponible. Intentá nuevamente más tarde." }, { status: 503 });
  }
}

export const GET = handle;
export const POST = handle;
