"use client";
import { SiteHeader } from "@/components/site-header";
import { FloatingWhatsApp } from "@/modules/commercial/contact-actions";
import { CommercialFooter } from "@/modules/commercial/commercial-page";
import { ContentText } from "@/modules/content/render-context";
import { PublicContent } from "@/modules/content/public-site";
import { DiagnosisForm } from "./diagnosis-form";

export function PublicDiagnosisPage() {
  return <PublicContent><DiagnosisPage /></PublicContent>;
}
export function DiagnosisPage({ preview = false }: { preview?: boolean }) {
  return <>
    <SiteHeader commercial />
    <main className="commercial-page diagnosis-page" id="inicio">
      <section className="commercial-hero texture"><div className="section-shell">
        <h1><ContentText id="page.diagnostico-inicial.title" /></h1>
        <p className="commercial-positioning"><ContentText id="page.diagnostico-inicial.positioning" /></p>
        <p className="section-lede"><ContentText id="page.diagnostico-inicial.description" /></p>
      </div></section>
      <section className="section-shell diagnosis-shell" aria-label="Formulario de diagnóstico inicial"><fieldset disabled={preview} className="admin-control-fieldset"><DiagnosisForm /></fieldset></section>
    </main>
    <FloatingWhatsApp />
    <CommercialFooter />
  </>;
}
