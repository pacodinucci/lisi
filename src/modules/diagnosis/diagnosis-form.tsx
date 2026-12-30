"use client";

import { useRef, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useHydrated } from "@/hooks/use-hydrated";
import { diagnosisFields, type DiagnosisData, type DiagnosisFieldName } from "./model";
import { callingCountries, emptyMeetingForm, meetingFormSchema, type MeetingFormInput, type MeetingFormOutput } from "./meeting-form-schema";
import { identifyRequest, readReceipt, type DiagnosisReceipt, type RequestIdentity } from "./form-state";
import { diagnosisWhatsAppHref } from "./whatsapp-summary";
import { whatsappHref } from "@/modules/commercial/contact-links";

type SavedDiagnosis = { receipt: DiagnosisReceipt; fields: DiagnosisData };
const personalFields: readonly DiagnosisFieldName[] = ["name", "organization", "role", "location", "email", "whatsapp"];

export function DiagnosisForm() {
  const hydrated = useHydrated();
  const requestIdentity = useRef<RequestIdentity | null>(null);
  const inFlight = useRef(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const [saved, setSaved] = useState<SavedDiagnosis | null>(null);
  const statusRef = useRef<HTMLDivElement>(null);
  const form = useForm<MeetingFormInput, unknown, MeetingFormOutput>({
    resolver: zodResolver(meetingFormSchema),
    defaultValues: emptyMeetingForm(),
    mode: "onSubmit",
    reValidateMode: "onChange",
  });
  const country = useWatch({ control: form.control, name: "callingCountry" });
  const disabled = !hydrated || busy;

  async function submit(data: MeetingFormOutput) {
    if (!hydrated || inFlight.current) return;
    const identity = identifyRequest(requestIdentity.current, data.fields);
    requestIdentity.current = identity;
    inFlight.current = true;
    setBusy(true);
    setFailure("");
    setSaved(null);
    try {
      const response = await fetch("/api/diagnosis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId: identity.requestId, fields: data.fields, consent: data.consent, website: data.website }),
        signal: AbortSignal.timeout(20000),
      });
      const body: unknown = await response.json();
      const receipt = readReceipt(response.status, body, identity.requestId);
      if (receipt) {
        setSaved({ receipt, fields: data.fields });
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

  function renderField(name: Exclude<DiagnosisFieldName, "whatsapp">) {
    const descriptor = diagnosisFields.find(field => field.name === name)!;
    return <Controller key={name} name={name} control={form.control} render={({ field, fieldState }) => {
      const id = `diagnosis-${name}`;
      const common = { ...field, id, required: descriptor.required, "aria-invalid": fieldState.invalid, "aria-describedby": [name === "email" ? "diagnosis-email-help" : "", fieldState.invalid ? `${id}-error` : ""].filter(Boolean).join(" ") || undefined };
      return <Field data-invalid={fieldState.invalid} data-disabled={disabled}>
        <FieldLabel htmlFor={id}>{descriptor.label}{descriptor.required ? " *" : ""}</FieldLabel>
        {descriptor.options ? <NativeSelect {...common}><NativeSelectOption value="">Selecciona una opción</NativeSelectOption>{descriptor.options.map(option => <NativeSelectOption value={option} key={option}>{option}</NativeSelectOption>)}</NativeSelect>
          : descriptor.type === "textarea" ? <Textarea {...common} maxLength={descriptor.maxLength} rows={4} />
            : <Input {...common} type={descriptor.type === "email" ? "email" : "text"} maxLength={descriptor.maxLength} autoComplete={name === "name" ? "name" : name === "email" ? "email" : name === "organization" ? "organization" : undefined} />}
        {name === "email" && <FieldDescription id="diagnosis-email-help">Opcional. Puedes dejarlo vacío; te contactaremos por WhatsApp.</FieldDescription>}
        {fieldState.invalid && <FieldError id={`${id}-error`} errors={[fieldState.error]} />}
      </Field>;
    }} />;
  }

  return <form className="diagnosis-form" action="/api/diagnosis" method="post" noValidate onSubmit={event => {
    void form.handleSubmit(submit, () => {
      setFailure("Revisa los campos indicados. Tu solicitud todavía no se envió.");
      setSaved(null);
    })(event);
  }} onChange={() => { setSaved(null); }} aria-busy={busy}>
    <p>Los campos con * son obligatorios. WhatsApp con código de país es obligatorio; el mail es opcional.</p>
    <fieldset disabled={disabled}>
      <legend className="sr-only">Datos de la reunión inicial</legend>
      <FieldGroup>
        <FieldSet>
          <FieldLegend>Tus datos</FieldLegend>
          <FieldGroup>
            {personalFields.filter((name): name is Exclude<DiagnosisFieldName, "whatsapp"> => name !== "whatsapp").map(renderField)}
            <Controller name="callingCountry" control={form.control} render={({ field, fieldState }) => <Field data-invalid={fieldState.invalid} data-disabled={disabled}>
              <FieldLabel htmlFor="diagnosis-callingCountry">País / prefijo de WhatsApp *</FieldLabel>
              <NativeSelect {...field} id="diagnosis-callingCountry" required autoComplete="tel-country-code" aria-invalid={fieldState.invalid} aria-describedby={fieldState.invalid ? "diagnosis-country-error" : undefined}>
                <NativeSelectOption value="">Selecciona un país</NativeSelectOption>
                {callingCountries.map(([code, label, prefix]) => <NativeSelectOption key={code} value={code}>{label} ({prefix})</NativeSelectOption>)}
                <NativeSelectOption value="other">Otro país / prefijo</NativeSelectOption>
              </NativeSelect>
              {fieldState.invalid && <FieldError id="diagnosis-country-error" errors={[fieldState.error]} />}
            </Field>} />
            {country === "other" && <Controller name="customCallingCode" control={form.control} render={({ field, fieldState }) => <Field data-invalid={fieldState.invalid} data-disabled={disabled}>
              <FieldLabel htmlFor="diagnosis-customCallingCode">Código de país *</FieldLabel>
              <Input {...field} id="diagnosis-customCallingCode" type="tel" required maxLength={4} placeholder="+44" autoComplete="tel-country-code" aria-invalid={fieldState.invalid} aria-describedby={fieldState.invalid ? "diagnosis-prefix-error" : undefined} />
              {fieldState.invalid && <FieldError id="diagnosis-prefix-error" errors={[fieldState.error]} />}
            </Field>} />}
            <Controller name="whatsappNumber" control={form.control} render={({ field, fieldState }) => <Field data-invalid={fieldState.invalid} data-disabled={disabled}>
              <FieldLabel htmlFor="diagnosis-whatsappNumber">Número de WhatsApp *</FieldLabel>
              <Input {...field} id="diagnosis-whatsappNumber" type="tel" required maxLength={32} autoComplete="tel-national" aria-invalid={fieldState.invalid} aria-describedby={`diagnosis-whatsapp-help${fieldState.invalid ? " diagnosis-whatsapp-error" : ""}`} />
              <FieldDescription id="diagnosis-whatsapp-help">Sin repetir el código de país ni el cero inicial. España: 612 345 678. Argentina: 9 11 1234 5678, sin 0 ni 15. Validamos el formato, no si el número tiene WhatsApp.</FieldDescription>
              {fieldState.invalid && <FieldError id="diagnosis-whatsapp-error" errors={[fieldState.error]} />}
            </Field>} />
          </FieldGroup>
        </FieldSet>
        <FieldSet>
          <FieldLegend>Qué necesitas</FieldLegend>
          <FieldGroup>{diagnosisFields.filter(field => !personalFields.includes(field.name)).map(field => renderField(field.name as Exclude<DiagnosisFieldName, "whatsapp">))}</FieldGroup>
        </FieldSet>
        <FieldSet>
          <FieldLegend>Privacidad y envío</FieldLegend>
          <FieldGroup>
            <Controller name="consent" control={form.control} render={({ field, fieldState }) => <Field data-invalid={fieldState.invalid} data-disabled={disabled}>
              <Field orientation="horizontal">
                <Checkbox id="diagnosis-consent" name={field.name} ref={field.ref} checked={field.value} onCheckedChange={value => { field.onChange(value === true); setSaved(null); }} onBlur={field.onBlur} disabled={disabled} required aria-invalid={fieldState.invalid} aria-describedby={`diagnosis-privacy${fieldState.invalid ? " diagnosis-consent-error" : ""}`} />
                <FieldLabel htmlFor="diagnosis-consent">Leí cómo se usarán mis datos. *</FieldLabel>
              </Field>
              <FieldDescription id="diagnosis-privacy">Lisi & Co usará estos datos para responder tu consulta. Se guardarán en su base de datos y se enviarán por correo mediante Resend a lisigonzalez59@gmail.com. No incluyas información clínica ni datos sensibles de otras personas. Puedes solicitar acceso o eliminación escribiendo a ese mail. Compartir el resumen por WhatsApp será una acción opcional tuya.</FieldDescription>
              {fieldState.invalid && <FieldError id="diagnosis-consent-error" errors={[fieldState.error]} />}
            </Field>} />
            <div hidden aria-hidden="true"><label htmlFor="diagnosis-website">Website</label><input id="diagnosis-website" {...form.register("website")} type="text" tabIndex={-1} autoComplete="off" /></div>
            <Button type="submit" size="lg" disabled={disabled}>{busy && <Spinner aria-label="Enviando" data-icon="inline-start" />}{busy ? "Enviando solicitud…" : "Solicitar reunión inicial"}</Button>
          </FieldGroup>
        </FieldSet>
      </FieldGroup>
    </fieldset>
    {!hydrated && <p>Activa JavaScript para enviar el formulario de forma segura, o escribe a Lisi por WhatsApp.</p>}
    <div ref={statusRef} tabIndex={-1} aria-live="polite" className="diagnosis-status">
      {failure && <Alert variant="destructive"><AlertTitle>No pudimos completar la solicitud</AlertTitle><AlertDescription>{failure}</AlertDescription></Alert>}
      {saved && <Alert><AlertTitle>¡Gracias! Recibimos tu solicitud de reunión inicial.</AlertTitle><AlertDescription>
        <p>Todavía no hay un horario reservado. Puedes escribir a Lisi por WhatsApp para coordinar la reunión.</p>
        <p>{saved.receipt.delivery === "sent" ? "Tu consulta quedó guardada y el servicio de correo aceptó el envío a Lisi. Esto no confirma su entrega en la bandeja de entrada." : "Tu consulta quedó guardada. La notificación por correo está pendiente; puedes contactar a Lisi por WhatsApp."}</p>
        <a href={diagnosisWhatsAppHref(saved.fields)} target="_blank" rel="noopener noreferrer">Coordinar por WhatsApp</a>
        <p>El botón prepara el mensaje. Revisa su contenido y envíalo desde WhatsApp si quieres compartirlo.</p>
      </AlertDescription></Alert>}
    </div>
    <a className="inline-link" href={whatsappHref()} target="_blank" rel="noopener noreferrer">También puedes escribir a Lisi por WhatsApp</a>
  </form>;
}
