import type { Metadata } from "next";
import { PublicDiagnosisPage } from "@/modules/diagnosis/diagnosis-page";

export const metadata: Metadata = {
  title: "Diagnóstico inicial | Lisi & Co",
  description: "Cuéntame sobre tu organización y el desafío a abordar. Te respondo personalmente por WhatsApp o mail.",
};

export default function Page() {
  return <PublicDiagnosisPage />;
}
