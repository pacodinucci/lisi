import type { Metadata } from "next";
import { Suspense } from "react";
import { ContentDashboard } from "@/modules/admin/dashboard";
import { AdminGate } from "@/modules/auth/access-gate";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Contenido | Lisi & Co", robots: { index: false, follow: false } };

export default function AdminPage() {
  return <Suspense fallback={<Skeleton className="min-h-svh w-full" aria-label="Verificando acceso" />}><AdminGate><ContentDashboard /></AdminGate></Suspense>;
}
