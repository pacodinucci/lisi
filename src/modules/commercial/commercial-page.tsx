"use client";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { commercialPages } from "./catalog";
import { ContactActions, FloatingWhatsApp } from "./contact-actions";
import { ContentText, useContent, useContentEditing } from "@/modules/content/render-context";
import { PublicContent } from "@/modules/content/public-site";

export function CommercialFooter() {
  const content = useContent();
  return <footer className="footer"><Link href={content.texts['page.footer.home.href']}><ContentText id="page.footer.home.label" /></Link><span><ContentText id="page.footer.tagline" /></span><Link href={content.texts['page.footer.contact.href']}><ContentText id="page.footer.contact.label" /></Link></footer>;
}
export function PublicCommercialPage({ slug }: { slug: string }) {
  return <PublicContent><CommercialPage slug={slug} /></PublicContent>;
}
export function CommercialPage({ slug }: { slug: string }) {
  const page = commercialPages[slug];
  const content = useContent();
  const sectionOrder = page.sectionOrder ?? page.sections.map((_, index) => index);
  const editing = useContentEditing();
  const text = (key: string) => <ContentText id={`page.${slug}.${key}`} />;
  return <>
    <SiteHeader commercial contactContext={slug} />
    <main className="commercial-page" data-page={slug} id="inicio">
      <section className="commercial-hero texture">
        <div className="section-shell">
          <p className="eyebrow">LISI & CO</p>
          <h1>{text('title')}</h1>
          <p className="commercial-positioning">{text('positioning')}</p>
          <p className="section-lede">{text('description')}</p>
          <ContactActions context={slug} />
        </div>
      </section>
      <div className="section-shell commercial-sections">
        {sectionOrder.map(index => {
          const section = page.sections[index];
          const itemOrder = section.itemOrder ?? section.items.map((_, itemIndex) => itemIndex);
          const items = itemOrder.map(itemIndex => <li key={itemIndex}>{text(`section.${index}.item.${itemIndex}`)}</li>);
          return <section key={index} data-section={index}>
            <h2>{text(`section.${index}.title`)}</h2>
            {section.description && <p className="commercial-section-description">{text(`section.${index}.description`)}</p>}
            {section.ordered ? <ol>{items}</ol> : section.items.length === 1 ? <p>{text(`section.${index}.item.0`)}</p> : <ul>{items}</ul>}
          </section>;
        })}
        {slug === "sobre-mi" && <section id="mi-obra" className="about-art" aria-labelledby="art-title">
          <h2 id="art-title">{text('art.title')}</h2>
          <p>{text('art.description')}</p>
          <a className="button button-blue" href={content.texts['page.sobre-mi.art.cta.href']} target="_blank" rel="noopener noreferrer">{text('art.cta.label')}</a>
        </section>}
        {page.related && <p><Link className="inline-link" href={content.texts[`page.${slug}.related.href`]}>{text('related.label')}</Link></p>}
        {page.faq && <section className="commercial-faq" aria-labelledby={`${slug}-faq-title`}>
          <h2 id={`${slug}-faq-title`}>{text('faq.title')}</h2>
          {page.faq.items.map((_, index) => <details className="commercial-faq-item" key={index} open={editing || undefined}>
            <summary>
              <h3>{text(`faq.${index}.question`)}</h3>
              <span className="commercial-faq-icon" aria-hidden="true" />
            </summary>
            <p>{text(`faq.${index}.answer`)}</p>
          </details>)}
        </section>}
        <section aria-label="Contacto" className="commercial-contact">
          <h2>{text('contact.title')}</h2>
          <p>{text('contact.description')}</p>
          <ContactActions context={slug} />
          <a className="inline-link" href={content.texts['contact.email.href']}>Escribir por mail</a>
          <a className="inline-link" href={content.texts["landing.link.68"]}>+54 9 11 3074-5282</a>
        </section>
      </div>
    </main>
    <FloatingWhatsApp context={slug} />
    <CommercialFooter />
  </>;
}
