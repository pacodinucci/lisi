import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getAdminAccess } from "@/lib/auth-access";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { SignOutButton } from "./sign-out-button";

function AccessFailure({ unavailable }: { unavailable: boolean }) {
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-4 p-6">
      <Alert variant="destructive" role="alert">
        <AlertTitle><h1>{unavailable ? "Acceso no disponible" : "Acceso denegado"}</h1></AlertTitle>
        <AlertDescription>{unavailable ? "No se pudo verificar tu sesión. Intentá nuevamente más tarde." : "Tu cuenta no tiene permiso para acceder al administrador."}</AlertDescription>
      </Alert>
      {!unavailable && <SignOutButton />}
    </div>
  );
}

export async function AdminGate({ children }: { children: ReactNode }) {
  const access = await getAdminAccess();
  if (access === "anonymous") redirect("/sign-in");
  if (access !== "authorized") return <AccessFailure unavailable={access === "unavailable"} />;
  return children;
}

export async function AuthEntry({ children }: { children: ReactNode }) {
  const access = await getAdminAccess();
  if (access === "authorized") redirect("/admin");
  if (access !== "anonymous") return <AccessFailure unavailable={access === "unavailable"} />;
  return children;
}
