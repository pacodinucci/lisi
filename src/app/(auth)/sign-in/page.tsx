import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/login-form";
import { Skeleton } from "@/components/ui/skeleton";
import { AuthEntry } from "@/modules/auth/access-gate";

export const metadata: Metadata = { title: "Iniciar sesión | Lisi & Co" };

export default function SignInPage() {
  return <Suspense fallback={<Skeleton className="h-80 w-full" aria-label="Cargando acceso" />}><AuthEntry><LoginForm /></AuthEntry></Suspense>;
}
