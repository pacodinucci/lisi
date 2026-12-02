import type { Metadata } from "next";
import { PublicCommercialPage } from "@/modules/commercial/commercial-page";
import { commercialPages } from "@/modules/commercial/catalog";

const content = commercialPages["contacto"];
export const metadata: Metadata = { title: `${content.title} | Lisi & Co`, description: content.description };

export default function Page() { return <PublicCommercialPage slug="contacto" />; }
