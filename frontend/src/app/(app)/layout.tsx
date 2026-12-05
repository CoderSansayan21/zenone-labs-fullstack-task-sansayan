"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { RouteSkeleton } from "@/components/layout/route-skeleton";
import { useAuth } from "@/lib/auth/auth-provider";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { status } = useAuth();
  useEffect(() => { if (status === "unauthenticated") router.replace("/login"); }, [router, status]);
  if (status === "loading" || status === "unauthenticated") return <RouteSkeleton />;
  return <AppShell>{children}</AppShell>;
}
