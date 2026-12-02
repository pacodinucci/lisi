"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { LogOutIcon } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Spinner } from "@/components/ui/spinner";
import { useHydrated } from "@/hooks/use-hydrated";

export function SignOutButton() {
  const router = useRouter();
  const hydrated = useHydrated();
  const submitting = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function signOut() {
    if (submitting.current) return;
    submitting.current = true;
    setPending(true);
    setError("");
    try {
      const result = await authClient.signOut();
      if (result.error) {
        setError("No se pudo cerrar la sesión. Volvé a intentar.");
        return;
      }
      router.replace("/sign-in");
      router.refresh();
    } catch {
      setError("No se pudo cerrar la sesión. Revisá tu conexión y volvé a intentar.");
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }
  return (
    <div className="flex flex-col gap-2">
      <Button variant="ghost" disabled={!hydrated || pending} onClick={() => void signOut()} aria-label="Cerrar sesión">
        {pending ? <Spinner aria-label="Cerrando sesión" data-icon="inline-start" /> : <LogOutIcon data-icon="inline-start" />}<span>{pending ? "Cerrando sesión…" : "Cerrar sesión"}</span>
      </Button>
      {error && <Alert variant="destructive" role="alert"><AlertDescription>{error}</AlertDescription></Alert>}
    </div>
  );
}
