import type { Metadata } from "next";
import { Suspense } from "react";
import { RegisterForm } from "@/components/register-form";
import { Skeleton } from "@/components/ui/skeleton";
import { AuthEntry } from "@/modules/auth/access-gate";

export const metadata: Metadata = { title: "Crear cuenta | Lisi & Co" };

export default function RegisterPage() {
  return <Suspense fallback={<Skeleton className="h-96 w-full" aria-label="Cargando acceso" />}><AuthEntry><RegisterForm /></AuthEntry></Suspense>;
}
