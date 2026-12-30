"use client";

import { useRef, useState, type FormEvent } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { useHydrated } from "@/hooks/use-hydrated";
import { whatsappHref } from "@/modules/commercial/contact-links";
import { identifyRequest, type DiagnosisReceipt, type RequestIdentity } from "@/modules/diagnosis/form-state";
import type { DiagnosisData } from "@/modules/diagnosis/model";
import { diagnosisWhatsAppHref } from "@/modules/diagnosis/whatsapp-summary";
import { briefFields, prepareBriefDiagnosis, sendBriefDiagnosis } from "./capture";

export type BriefDiagnosisFormProps = { context?: string; onBack?: () => void };

type Stage = "edit" | "review" | "sent";

const privacyNotice = "Lisi & Co usará estos datos para responder tu consulta. Se guardarán en su base de datos y se enviarán por correo mediante Resend a lisigonzalez59@gmail.com. No incluyas información clínica ni datos sensibles de otras personas. Puedes solicitar acceso o eliminación escribiendo a ese mail. Compartir el resumen por WhatsApp será una acción opcional tuya.";
const closingNotice = "Si cierras este panel antes de enviar, lo que escribiste puede perderse.";
const staticFailure = "No pudimos confirmar el envío. Conservamos tus datos para que puedas reintentar o escribir por WhatsApp.";
const autoCompleteByField: Record<string, string> = {
  name: "name",
  organization: "organization",
  country: "country-name",
  email: "email",
  whatsapp: "tel",
};

function inputType(type: string) {
  return type === "email" ? "email" : type === "tel" ? "tel" : "text";
}

/** `country` is mapped to the shared `location` diagnostic value. */
function preparedValue(data: DiagnosisData | null, name: string) {
  if (!data) return "";
  if (name === "country") return data.location;
  return (data as Record<string, string>)[name] ?? "";
}

/**
 * S5: short diagnosis/contact flow. Six captured fields, a review step and an explicit
 * send. Nothing is sent when the panel opens, a question is selected, the review is shown
 * or the panel closes, and failed attempts keep both the data and the request identity.
 */
export function BriefDiagnosisForm({ context = "inicio", onBack }: BriefDiagnosisFormProps) {
  const hydrated = useHydrated();
  const identity = useRef<RequestIdentity | null>(null);
  const inFlight = useRef(false);
  const statusRef = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState<Stage>("edit");
  const [prepared, setPrepared] = useState<DiagnosisData | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState("");
  const [consent, setConsent] = useState(false);
  const [receipt, setReceipt] = useState<DiagnosisReceipt | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!hydrated || inFlight.current || stage === "sent") return;
    const form = event.currentTarget;

    if (stage === "edit") {
      const input = Object.fromEntries(briefFields.map(field => [field.name, String(new FormData(form).get(field.name) ?? "")]));
      const validation = prepareBriefDiagnosis(input);
      if (!validation.ok) {
        setErrors(validation.errors);
        setFailure("Revisa los campos indicados. Tu consulta todavía no se envió.");
        const first = briefFields.find(field => validation.errors[field.name]);
        form.querySelector<HTMLElement>(`#brief-${first?.name ?? "name"}`)?.focus();
        return;
      }
      setErrors({});
      setFailure("");
      setPrepared(validation.data);
      setConsent(false);
      setStage("review");
      return;
    }

    if (!prepared) return;
    if (!consent) {
      setErrors({ consent: "Confirma que leíste cómo se usarán tus datos." });
      return;
    }
    const requestIdentity = identifyRequest(identity.current, prepared);
    identity.current = requestIdentity;
    inFlight.current = true;
    setBusy(true);
    setErrors({});
    setFailure("");
    try {
      const result = await sendBriefDiagnosis({
        fields: prepared,
        requestId: requestIdentity.requestId,
        consent: true,
        website: String(new FormData(form).get("website") ?? ""),
      });
      if (result.ok) {
        setReceipt(result.receipt);
        setStage("sent");
      } else {
        setFailure(result.message);
        setConsent(false);
        if (result.errors) {
          setErrors(result.errors);
          setStage("edit");
        }
      }
    } catch {
      setFailure(staticFailure);
    } finally {
      inFlight.current = false;
      setBusy(false);
      requestAnimationFrame(() => statusRef.current?.focus());
    }
  }

  return <form className="assistant-brief-form" action="/api/diagnosis" method="post" noValidate aria-busy={busy} onSubmit={submit}>
    <div hidden aria-hidden="true"><label htmlFor="brief-website">Website</label><input id="brief-website" name="website" type="text" tabIndex={-1} autoComplete="off" /></div>
    <fieldset disabled={!hydrated || busy}>
      <legend className="sr-only">Consulta breve para Lisi &amp; Co</legend>
      {stage === "edit" && <FieldGroup>
        {briefFields.map(field => {
          const id = `brief-${field.name}`;
          const error = errors[field.name];
          const describedBy = error ? `${id}-error` : field.name === "email" || field.name === "whatsapp" ? "brief-contact-help" : undefined;
          return <Field key={field.name} data-invalid={!!error}>
            <FieldLabel htmlFor={id}>{field.label}{field.required ? " *" : ""}</FieldLabel>
            {field.options
              ? <NativeSelect id={id} name={field.name} required={field.required} defaultValue={preparedValue(prepared, field.name)} aria-invalid={!!error} aria-describedby={describedBy}>
                <NativeSelectOption value="">Elige una opción</NativeSelectOption>
                {field.options.map(option => <NativeSelectOption value={option} key={option}>{option}</NativeSelectOption>)}
              </NativeSelect>
              : <Input id={id} name={field.name} type={inputType(field.type)} required={field.required} maxLength={field.maxLength} autoComplete={autoCompleteByField[field.name]} defaultValue={preparedValue(prepared, field.name)} aria-invalid={!!error} aria-describedby={describedBy} />}
            {error && <FieldDescription id={`${id}-error`}>{error}</FieldDescription>}
            {field.name === "whatsapp" && <FieldDescription id="brief-contact-help">WhatsApp es obligatorio: incluye + y el código de país, por ejemplo +34 612 345 678. El mail es opcional.</FieldDescription>}
          </Field>;
        })}
        <FieldDescription>{privacyNotice}</FieldDescription>
        <FieldDescription>{closingNotice}</FieldDescription>
        <div className="flex flex-col gap-2">
          <Button type="submit" size="lg" disabled={!hydrated || busy}>Revisar consulta</Button>
          {onBack && <Button type="button" variant="outline" onClick={onBack}>Volver a las preguntas</Button>}
        </div>
      </FieldGroup>}
      {stage === "review" && prepared && <FieldGroup>
        <FieldSet>
          <FieldLegend variant="label">Revisa tu consulta</FieldLegend>
          <FieldDescription>Estos son los datos que se enviarán a Lisi. Todavía no se enviaron.</FieldDescription>
          <FieldGroup>
            {briefFields.map(field => <Field key={field.name}>
              <FieldTitle>{field.label}</FieldTitle>
              <FieldDescription>{preparedValue(prepared, field.name) || "No indicado"}</FieldDescription>
            </Field>)}
          </FieldGroup>
        </FieldSet>
        <Field data-invalid={!!errors.consent}>
          <FieldLabel htmlFor="brief-consent"><input id="brief-consent" name="consent" type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)} aria-invalid={!!errors.consent} aria-describedby="brief-privacy" />Leí cómo se usarán mis datos. *</FieldLabel>
          <FieldDescription id="brief-privacy">{privacyNotice}</FieldDescription>
          {errors.consent && <FieldDescription>{errors.consent}</FieldDescription>}
        </Field>
        <FieldDescription>{closingNotice}</FieldDescription>
        <div className="flex flex-col gap-2">
          <Button type="submit" size="lg" disabled={!hydrated || busy}>{busy ? "Enviando consulta…" : "Enviar consulta a Lisi"}</Button>
          <Button type="button" variant="outline" disabled={busy} onClick={() => { setConsent(false); setErrors({}); setFailure(""); setStage("edit"); }}>Volver a editar</Button>
        </div>
      </FieldGroup>}
    </fieldset>
    <noscript>Activa JavaScript para enviar el formulario de forma segura, o escribe a Lisi por WhatsApp.</noscript>
    <div ref={statusRef} tabIndex={-1} aria-live="polite" className="flex flex-col gap-2">
      {failure && <Alert variant="destructive">
        <AlertTitle>No pudimos enviar tu consulta</AlertTitle>
        <AlertDescription>
          <p>{failure}</p>
          <a href={whatsappHref(context)} target="_blank" rel="noopener noreferrer">Escribir por WhatsApp</a>
        </AlertDescription>
      </Alert>}
      {stage === "sent" && receipt && prepared && <Alert>
        <AlertTitle>Recibimos tu consulta</AlertTitle>
        <AlertDescription>
          <p>{receipt.delivery === "sent"
            ? "Tu consulta quedó guardada y el servicio de correo aceptó el envío a Lisi. Esto no confirma su entrega en la bandeja de entrada."
            : "Tu consulta quedó guardada. La notificación por correo está pendiente; puedes avisar por WhatsApp."}</p>
          <p>Lisi responde personalmente. Si quieres adelantar el contacto, escribe por WhatsApp.</p>
          <a href={diagnosisWhatsAppHref(prepared)} target="_blank" rel="noopener noreferrer">Compartir mi consulta por WhatsApp</a>
          <p>Ese enlace prepara un mensaje con tus datos. Revísalo y envíalo desde WhatsApp si quieres compartirlo.</p>
        </AlertDescription>
      </Alert>}
    </div>
  </form>;
}
