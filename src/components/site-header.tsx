"use client";

import { useState } from "react";
import { useContent, ContentText } from "@/modules/content/render-context";
import { ArrowRight, Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { commercialNavigation } from "@/modules/commercial/catalog";
import { whatsappHref } from "@/modules/commercial/contact-links";

const links = [
  { href: "#sobre-lisi", label: "Sobre Lisi" },
  { href: "#servicios", label: "Servicios" },
  { href: "#experiencias", label: "Experiencias" },
  { href: "#contacto", label: "Contacto" },
];

export function SiteHeader({ commercial = false, contactContext = "inicio" }: { commercial?: boolean; contactContext?: string }) {
 const content = useContent();
  const [open, setOpen] = useState(false);
  return (
    <header className={cn("site-header", commercial && "commercial-header")} onKeyDown={(event) => { if (event.key === "Escape") { setOpen(false); event.currentTarget.querySelector<HTMLButtonElement>(".menu-toggle")?.focus(); } }}>
      {commercial && <Link className="commercial-brand" href="/" aria-label="Lisi & Co — Inicio">LISI & CO</Link>}
      <button
        className="menu-toggle"
        type="button"
        aria-label={open ? "Cerrar menú" : "Abrir menú"}
        aria-expanded={open}
        aria-controls="main-nav"
        onClick={() => setOpen(!open)}
      >
        {open ? <X size={24} /> : <Menu size={24} />}
      </button>
      <nav id="main-nav" className={cn("main-nav", open && "is-open")} aria-label="Navegación principal">
        {commercial ? commercialNavigation.map(link => <Link key={link.href} href={content.texts[`page.navbar.${link.href.slice(1)}.href`]} onClick={() => setOpen(false)}><ContentText id={`page.navbar.${link.href.slice(1)}.label`} /></Link>) : links.map((link) => (
          <a key={link.href} href={link.href} onClick={() => setOpen(false)}><ContentText id={`navbar.${link.href}`} /></a>
        ))}
        <a className="nav-cta reveal-cta" href={commercial ? whatsappHref(contactContext) : content.texts["contact.email.href"]} onClick={() => setOpen(false)}><ContentText id="navbar.text.072" /><span className="cta-arrow" aria-hidden="true"><ArrowRight size={18} /></span></a>
      </nav>
    </header>
  );
}
