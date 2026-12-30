"use client";

import Link from "next/link";
import { useState } from "react";
import { CalendarDays, MessageCircle, Sparkles } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { NativeSelect, NativeSelectOptGroup, NativeSelectOption } from "@/components/ui/native-select";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { googleBookingHref, whatsappHref } from "@/modules/commercial/contact-links";
import { assistantFaqs, assistantIntroduction, fallbackAnswer, getAssistantAnswer } from "./content";
import { BriefDiagnosisForm } from "./brief-diagnosis-form";

export type GuidedAssistantProps = { context?: string; bookingUrl?: string };

export type GuidedAssistantPanelProps = {
  context?: string;
  bookingUrl?: string;
  faqId?: string;
  onFaqChange?: (id: string) => void;
  onStartBrief?: () => void;
};

const diagnosisHref = "/reunion-inicial";
const questionFieldId = "guided-assistant-question";

const faqGroups = assistantFaqs.reduce<string[]>((groups, faq) => (faq.group && !groups.includes(faq.group) ? [...groups, faq.group] : groups), []);
const ungroupedFaqs = assistantFaqs.filter(faq => !faq.group);

/**
 * S1, S4, S6: permanent handoff of the guided panel. WhatsApp is always available,
 * Google Calendar only for a validated booking URL, and the full diagnosis form is
 * linked from every state.
 */
export function AssistantHandoffFooter({ context = "inicio", bookingUrl }: Pick<GuidedAssistantProps, "context" | "bookingUrl">) {
  const booking = googleBookingHref(bookingUrl);
  return <div className="guided-assistant-footer flex flex-col gap-2">
    <Button variant="secondary" render={<a href={whatsappHref(context)} target="_blank" rel="noopener noreferrer" />} nativeButton={false}>
      <MessageCircle data-icon="inline-start" aria-hidden="true" />Escribir por WhatsApp
    </Button>
    {booking
      ? <Button variant="outline" render={<a href={booking} target="_blank" rel="noopener noreferrer" />} nativeButton={false}>
        <CalendarDays data-icon="inline-start" aria-hidden="true" />Agendar reunión
      </Button>
      : <p className="text-sm text-muted-foreground">La agenda de reuniones todavía no está disponible en el sitio. Puedes coordinar un horario por WhatsApp.</p>}
    <Link className="inline-link" href={diagnosisHref}>Agendar reunión inicial sin costo</Link>
  </div>;
}

/**
 * S1, S4, S5: finite guided FAQ panel. It is not a message transcript: visitors pick a
 * prepared question, read Lisi & Co's prepared answer, and can move to the brief form.
 */
export function GuidedAssistantPanel({ context = "inicio", bookingUrl, faqId = "", onFaqChange, onStartBrief }: GuidedAssistantPanelProps) {
  const selected = assistantFaqs.find(faq => faq.id === faqId) ?? null;
  const unknown = faqId !== "" && !selected;
  const answer = selected ? getAssistantAnswer(selected.id) : unknown ? fallbackAnswer : assistantIntroduction;

  return <>
    <div className="guided-assistant-body flex flex-col gap-4">
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor={questionFieldId}>Elige una pregunta</FieldLabel>
          <NativeSelect id={questionFieldId} name={questionFieldId} value={selected?.id ?? ""} onChange={event => onFaqChange?.(event.target.value)}>
            <NativeSelectOption value="">Elige una pregunta de la lista</NativeSelectOption>
            {ungroupedFaqs.map(faq => <NativeSelectOption value={faq.id} key={faq.id}>{faq.question}</NativeSelectOption>)}
            {faqGroups.map(group => <NativeSelectOptGroup key={group} label={group}>
              {assistantFaqs.filter(faq => faq.group === group).map(faq => <NativeSelectOption value={faq.id} key={faq.id}>{faq.question}</NativeSelectOption>)}
            </NativeSelectOptGroup>)}
          </NativeSelect>
          <FieldDescription>Respuestas preparadas de Lisi &amp; Co. Si tu consulta no aparece en la lista, puedes escribirle por WhatsApp.</FieldDescription>
        </Field>
      </FieldGroup>

      <section aria-live="polite" className="flex flex-col gap-2">
        {selected && <h3 className="text-base font-medium">{selected.question}</h3>}
        <p>{answer}</p>
        {selected?.pending && <Alert>
          <AlertTitle>Respuesta a confirmar</AlertTitle>
          <AlertDescription>Lisi todavía no confirmó este detalle. Puede contártelo por WhatsApp o en una reunión.</AlertDescription>
        </Alert>}
        {selected?.serviceHref && <Link className="inline-link" href={selected.serviceHref}>Ver más sobre este servicio</Link>}
      </section>

      <div className="flex flex-col gap-2">
        <p className="text-sm">¿Es otra consulta? Escribe por WhatsApp y Lisi te responde personalmente.</p>
        <a className="inline-link" href={whatsappHref(context)} target="_blank" rel="noopener noreferrer">Otra consulta por WhatsApp</a>
      </div>

      <Button type="button" size="lg" onClick={onStartBrief}>Tomar una consulta breve</Button>
      <p className="text-sm text-muted-foreground">Nombre, país, qué necesitas y WhatsApp con código de país. El mail es opcional. Nada se envía hasta que lo confirmes.</p>
    </div>
    <AssistantHandoffFooter context={context} bookingUrl={bookingUrl} />
  </>;
}

/**
 * S1, S6: separate launcher for the guided panel. WhatsApp keeps its own floating
 * anchor; this control only opens the Sheet, which owns Escape and focus handling.
 */
export function GuidedAssistant({ context = "inicio", bookingUrl }: GuidedAssistantProps) {
  const [open, setOpen] = useState(false);
  const [faqId, setFaqId] = useState("");
  const [view, setView] = useState<"faq" | "brief">("faq");

  return <Sheet open={open} onOpenChange={next => { setOpen(next); if (!next) setView("faq"); }}>
    <SheetTrigger render={<Button variant="secondary" className="guided-assistant-launcher" aria-label="Abrir el asistente de Lisi & Co" />}>
      <Sparkles data-icon="inline-start" aria-hidden="true" />Asistente
    </SheetTrigger>
    <SheetContent side="right" className="guided-assistant-panel" showCloseButton={false}>
      <SheetHeader>
        <SheetTitle>Asistente de Lisi &amp; Co</SheetTitle>
        <SheetDescription>Preguntas frecuentes y cómo empezar. Las respuestas son de Lisi &amp; Co: no hay respuestas generadas automáticamente.</SheetDescription>
        <SheetClose render={<Button variant="outline" size="sm" />}>Cerrar</SheetClose>
      </SheetHeader>
      {view === "brief"
        ? <>
          <div className="guided-assistant-body">
            <BriefDiagnosisForm context={context} onBack={() => setView("faq")} />
          </div>
          <AssistantHandoffFooter context={context} bookingUrl={bookingUrl} />
        </>
        : <GuidedAssistantPanel context={context} bookingUrl={bookingUrl} faqId={faqId} onFaqChange={setFaqId} onStartBrief={() => setView("brief")} />}
    </SheetContent>
  </Sheet>;
}
