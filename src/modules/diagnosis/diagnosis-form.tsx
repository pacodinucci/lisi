"use client";

import { useRef, useState, type FormEvent } from "react";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useHydrated } from "@/hooks/use-hydrated";
import { diagnosisFields, validateDiagnosis, type DiagnosisData } from "./model";
import { identifyRequest, readReceipt, type DiagnosisReceipt, type RequestIdentity } from "./form-state";
import { diagnosisWhatsAppHref } from "./whatsapp-summary";
import { whatsappHref } from "@/modules/commercial/contact-links";

type UiField = { name: keyof DiagnosisData; label: string; type?: string; options?: readonly string[]; required?: boolean; maxLength: number };
const fields = diagnosisFields as readonly UiField[];
type SavedDiagnosis = { receipt: DiagnosisReceipt; fields: DiagnosisData };

export function DiagnosisForm() {
  const hydrated = useHydrated();
  const requestIdentity = useRef<RequestIdentity | null>(null);
  const inFlight = useRef(false);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState("");
  const [saved, setSaved] = useState<SavedDiagnosis | null>(null);
  const statusRef = useRef<HTMLDivElement>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!hydrated || inFlight.current) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const input = Object.fromEntries(fields.map(field => [field.name, data.get(field.name) ?? ""]));
    const validation = validateDiagnosis(input);
    const consent = data.get("consent") === "on";
    const issues = validation.ok ? {} : validation.errors;
    if (!validation.ok || !consent) {
      setErrors({ ...issues, ...(!consent ? { consent: "Confirma que leíste cómo se usarán tus datos." } : {}) });
      setFailure("Revisa los campos indicados. Tu solicitud todavía no se envió.");
      setSaved(null);
      const first = fields.find(field => issues[field.name]);
      form.querySelector<HTMLElement>(`#diagnosis-${first?.name ?? "consent"}`)?.focus();
      return;
    }
    const identity = identifyRequest(requestIdentity.current, validation.data);
    requestIdentity.current = identity;
    inFlight.current = true;
    setBusy(true);
    setErrors({});
    setFailure("");
    setSaved(null);
    try {
      const response = await fetch("/api/diagnosis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId: identity.requestId, fields: validation.data, consent: true, website: data.get("website") ?? "" }),
        signal: AbortSignal.timeout(20000),
      });
      const body: unknown = await response.json();
      const receipt = readReceipt(response.status, body, identity.requestId);
      if (receipt) {
        setSaved({ receipt, fields: validation.data });
      } else {
        setFailure(response.status === 429
          ? "Recibimos muchas consultas en este momento. Intenta más tarde o escribe a Lisi por WhatsApp."
          : response.status === 503
            ? "El formulario no está disponible en este momento. Conservamos lo que escribiste; puedes reintentar o contactar a Lisi por WhatsApp."
            : "No pudimos confirmar la recepción. Conservamos lo que escribiste para que puedas reintentar.");
      }
    } catch {
      setFailure("No pudimos confirmar la recepción. Conservamos lo que escribiste. Reintenta con los mismos datos o escribe a Lisi por WhatsApp.");
    } finally {
      inFlight.current = false;
      setBusy(false);
      requestAnimationFrame(() => statusRef.current?.focus());
    }
  }

  return <form className="diagnosis-form" action="/api/diagnosis" method="post" noValidate onSubmit={submit} onChange={() => { setSaved(null); }} aria-busy={busy}>
    <p>Los campos con * son obligatorios. Indica al menos un medio de contacto: mail o WhatsApp.</p>
    <fieldset disabled={!hydrated || busy}>
      <legend className="sr-only">Datos del diagnóstico inicial</legend>
      <FieldGroup>
        {fields.map(field => {
          const id = `diagnosis-${field.name}`;
          const describedBy = errors[field.name] ? `${id}-error` : field.name === "email" || field.name === "whatsapp" ? "diagnosis-contact-help" : undefined;
          const common = { id, name: field.name, required: field.required, "aria-invalid": !!errors[field.name], "aria-describedby": describedBy };
          return <Field key={field.name} data-invalid={!!errors[field.name]}>
            <FieldLabel htmlFor={id}>{field.label}{field.required ? " *" : ""}</FieldLabel>
            {field.options ? <NativeSelect {...common} defaultValue=""><NativeSelectOption value="">Selecciona una opción</NativeSelectOption>{field.options.map(option => <NativeSelectOption value={option} key={option}>{option}</NativeSelectOption>)}</NativeSelect>
              : field.type === "textarea" ? <Textarea {...common} maxLength={field.maxLength} rows={4} />
                : <Input {...common} type={field.type === "email" ? "email" : field.name === "whatsapp" ? "tel" : "text"} maxLength={field.maxLength} autoComplete={field.name === "name" ? "name" : field.name === "email" ? "email" : field.name === "whatsapp" ? "tel" : field.name === "organization" ? "organization" : undefined} />}
            {errors[field.name] && <FieldDescription id={`${id}-error`}>{errors[field.name]}</FieldDescription>}
          </Field>;
        })}
        <FieldDescription id="diagnosis-contact-help">Mail o WhatsApp: completa al menos uno. Para WhatsApp, incluye el código de país.</FieldDescription>
        <Field data-invalid={!!errors.consent}>
          <FieldLabel htmlFor="diagnosis-consent"><input id="diagnosis-consent" name="consent" type="checkbox" required aria-invalid={!!errors.consent} aria-describedby="diagnosis-privacy" />Leí cómo se usarán mis datos. *</FieldLabel>
          <FieldDescription id="diagnosis-privacy">Lisi & Co usará estos datos para responder tu consulta. Se guardarán en su base de datos y se enviarán por correo mediante Resend a lisigonzalez59@gmail.com. No incluyas información clínica ni datos sensibles de otras personas. Puedes solicitar acceso o eliminación escribiendo a ese mail. Compartir el resumen por WhatsApp será una acción opcional tuya.</FieldDescription>
          {errors.consent && <FieldDescription>{errors.consent}</FieldDescription>}
        </Field>
        <div hidden aria-hidden="true"><label htmlFor="diagnosis-website">Website</label><input id="diagnosis-website" name="website" type="text" tabIndex={-1} autoComplete="off" /></div>
        <Button type="submit" size="lg" disabled={!hydrated || busy}>{busy ? "Enviando solicitud…" : "Solicitar diagnóstico inicial"}</Button>
      </FieldGroup>
    </fieldset>
    <noscript>Activa JavaScript para enviar el formulario de forma segura, o escribe a Lisi por WhatsApp.</noscript>
    <div ref={statusRef} tabIndex={-1} aria-live="polite" className="diagnosis-status">
      {failure && <Alert variant="destructive"><AlertTitle>No pudimos completar la solicitud</AlertTitle><AlertDescription>{failure}</AlertDescription></Alert>}
      {saved && <Alert><AlertTitle>Recibimos tu diagnóstico inicial</AlertTitle><AlertDescription>
        <p>{saved.receipt.delivery === "sent" ? "Tu consulta quedó guardada y el servicio de correo aceptó el envío a Lisi. Esto no confirma su entrega en la bandeja de entrada." : "Tu consulta quedó guardada. La notificación por correo está pendiente; puedes contactar a Lisi por WhatsApp."}</p>
        <a href={diagnosisWhatsAppHref(saved.fields)} target="_blank" rel="noopener noreferrer">Compartir diagnóstico por WhatsApp</a>
        <p>El botón prepara el mensaje. Revisa su contenido y envíalo desde WhatsApp si quieres compartirlo.</p>
      </AlertDescription></Alert>}
    </div>
    <a className="inline-link" href={whatsappHref()} target="_blank" rel="noopener noreferrer">También puedes escribir a Lisi por WhatsApp</a>
  </form>;
}
