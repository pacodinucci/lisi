import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { commercialNavigation } from "./catalog";
import { ContentText, useContent } from "@/modules/content/render-context";

export function OfferList() {
  const content = useContent();
  return <section id="servicios" className="services section-pad texture" aria-labelledby="services-title">
    <div className="section-shell">
      <div className="section-heading"><div><p className="eyebrow"><ContentText id="page.landing.offers.eyebrow" /></p><h2 id="services-title" className="display-title"><ContentText id="page.landing.offers.title" /> <em><ContentText id="page.landing.offers.emphasis" /></em></h2></div><p><ContentText id="page.landing.offers.description" /></p></div>
      <div className="service-list">{commercialNavigation.slice(0, 4).map((link, index) => <Link className="service-row" href={content.texts[`page.navbar.${link.href.slice(1)}.href`]} key={link.href}>
        <span className="service-number">0{index + 1}</span><h3><ContentText id={`page.navbar.${link.href.slice(1)}.label`} /></h3><p><ContentText id={`page.${link.href.slice(1)}.description`} /></p><ArrowUpRight className="service-arrow" size={22} aria-hidden="true" />
      </Link>)}</div>
      <p className="commercial-other-services"><ContentText id="page.landing.offers.other" /></p>
    </div>
  </section>;
}
