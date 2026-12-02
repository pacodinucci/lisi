"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { PasswordField } from "@/modules/auth/password-field";
import { useHydrated } from "@/hooks/use-hydrated";

// Registration uses the same official login-03 composition as sign-in.
export function RegisterForm() {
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
    const name = String(values.get("name") ?? "").trim();
    const email = String(values.get("email") ?? "").trim();
    const password = String(values.get("password") ?? "");
    const confirmation = String(values.get("confirm-password") ?? "");
    const nextErrors: Record<string, string> = {};
    if (!name) nextErrors.name = "Ingresá tu nombre.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) nextErrors.email = "Ingresá un email válido.";
    if (password.length < 8 || password.length > 128) nextErrors.password = "Usá entre 8 y 128 caracteres.";
    if (password !== confirmation || !confirmation) nextErrors["confirm-password"] = "Las contraseñas no coinciden.";
    setErrors(nextErrors);
    setError("");
    if (Object.keys(nextErrors).length) {
      (form.elements.namedItem(Object.keys(nextErrors)[0]) as HTMLElement)?.focus();
      return;
    }
    submitting.current = true;
    setPending(true);
    try {
      const result = await authClient.signUp.email({ name, email, password });
      if (result.error) {
        setError(result.error.status === 429 ? "Demasiados intentos. Esperá un minuto y volvé a intentar." : result.error.status >= 500 ? "No se pudo crear la cuenta. Intentá nuevamente más tarde." : "No se pudo crear la cuenta con estos datos.");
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
          <CardTitle><h1>Crear cuenta</h1></CardTitle>
          <CardDescription>Completá tus datos para crear tu cuenta.</CardDescription>
        </CardHeader>
        <CardContent>
          <form noValidate onSubmit={submit} aria-busy={pending}>
            <fieldset disabled={!hydrated || pending} className="min-w-0">
              <FieldGroup>
                <Field data-invalid={!!errors.name}>
                  <FieldLabel htmlFor="name">Nombre</FieldLabel>
                  <Input id="name" name="name" autoComplete="name" required aria-invalid={!!errors.name} aria-describedby={errors.name ? "name-error" : undefined} />
                  {errors.name && <FieldError id="name-error">{errors.name}</FieldError>}
                </Field>
                <Field data-invalid={!!errors.email}>
                  <FieldLabel htmlFor="email">Email</FieldLabel>
                  <Input id="email" name="email" type="email" autoComplete="email" required aria-invalid={!!errors.email} aria-describedby={errors.email ? "email-error" : undefined} />
                  {errors.email && <FieldError id="email-error">{errors.email}</FieldError>}
                </Field>
                <PasswordField id="password" label="Contraseña" autoComplete="new-password" error={errors.password} description="Entre 8 y 128 caracteres." />
                <PasswordField id="confirm-password" label="Confirmar contraseña" autoComplete="new-password" error={errors["confirm-password"]} />
                {error && <Alert variant="destructive" role="alert"><AlertDescription>{error}</AlertDescription></Alert>}
                <Field>
                  <Button type="submit" disabled={pending}>{pending && <Spinner aria-label="Creando cuenta" data-icon="inline-start" />}{pending ? "Creando cuenta…" : "Crear cuenta"}</Button>
                  <FieldDescription className="text-center">¿Ya tenés una cuenta? <Link href="/sign-in">Ya tengo una cuenta</Link></FieldDescription>
                </Field>
              </FieldGroup>
            </fieldset>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
