import type { Metadata } from "next";
import { Suspense } from "react";
import ContentPreview from "@/modules/admin/content-preview";
import { AdminGate } from "@/modules/auth/access-gate";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Vista previa | Lisi & Co", robots: { index: false, follow: false } };

export default function PreviewPage() {
  return <Suspense fallback={<Skeleton className="min-h-svh w-full" aria-label="Verificando acceso" />}><AdminGate><ContentPreview /></AdminGate></Suspense>;
}
