"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { PasswordField } from "@/modules/auth/password-field";
import { useHydrated } from "@/hooks/use-hydrated";

// Adapted from the official shadcn login-03 block (base-nova).
export function LoginForm() {
  const router = useRouter();
  const hydrated = useHydrated();
  const submitting = useRef(false);
  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const email = String(values.get("email") ?? "").trim();
    const password = String(values.get("password") ?? "");
    const nextErrors: Record<string, string> = {};
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) nextErrors.email = "Ingresá un email válido.";
    if (!password) nextErrors.password = "Ingresá tu contraseña.";
    setErrors(nextErrors);
    setError("");
    if (Object.keys(nextErrors).length) {
      (form.elements.namedItem(Object.keys(nextErrors)[0]) as HTMLElement)?.focus();
      return;
    }
    submitting.current = true;
    setPending(true);
    try {
      const result = await authClient.signIn.email({ email, password });
      if (result.error) {
        setError(result.error.status === 401 ? "Email o contraseña incorrectos." : result.error.status === 429 ? "Demasiados intentos. Esperá un minuto y volvé a intentar." : "No se pudo iniciar sesión. Intentá nuevamente más tarde.");
        return;
      }
      router.replace("/admin");
      router.refresh();
    } catch {
      setError("No se pudo conectar. Revisá tu conexión y volvé a intentar.");
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader className="text-center">
          <CardTitle><h1>Iniciar sesión</h1></CardTitle>
          <CardDescription>Ingresá con tu cuenta para acceder al administrador.</CardDescription>
        </CardHeader>
        <CardContent>
          <form noValidate onSubmit={submit} aria-busy={pending}>
            <fieldset disabled={!hydrated || pending} className="min-w-0">
              <FieldGroup>
                <Field data-invalid={!!errors.email}>
                  <FieldLabel htmlFor="email">Email</FieldLabel>
                  <Input id="email" name="email" type="email" autoComplete="email" required aria-invalid={!!errors.email} aria-describedby={errors.email ? "email-error" : undefined} />
                  {errors.email && <FieldError id="email-error">{errors.email}</FieldError>}
                </Field>
                <PasswordField id="password" label="Contraseña" autoComplete="current-password" error={errors.password} />
                {error && <Alert variant="destructive" role="alert"><AlertDescription>{error}</AlertDescription></Alert>}
                <Field>
                  <Button type="submit" disabled={pending}>{pending && <Spinner aria-label="Iniciando sesión" data-icon="inline-start" />}{pending ? "Ingresando…" : "Iniciar sesión"}</Button>
                  <FieldDescription className="text-center">¿No tenés una cuenta? <Link href="/register">Crear cuenta</Link></FieldDescription>
                </Field>
              </FieldGroup>
            </fieldset>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
