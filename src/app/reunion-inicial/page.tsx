import type { Metadata } from "next";
import { PublicDiagnosisPage } from "@/modules/diagnosis/diagnosis-page";

export const metadata: Metadata = {
  title: "Reunión inicial sin costo | Lisi & Co",
  description: "Agenda una reunión inicial sin costo para conocer tu pedido y tus objetivos. El diagnóstico y los servicios se cotizan después.",
};

export default function Page() {
  return <PublicDiagnosisPage />;
}
