"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { RouteSkeleton } from "@/components/layout/route-skeleton";
import { useAuth } from "@/lib/auth/auth-provider";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { status } = useAuth();
  useEffect(() => { if (status === "authenticated") router.replace("/tasks"); }, [router, status]);
  if (status === "loading" || status === "authenticated") return <RouteSkeleton />;
  return <main className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-background px-5 py-8 sm:px-8"><div aria-hidden="true" className="pointer-events-none absolute -left-32 -top-32 size-96 rounded-full bg-primary-soft/60 blur-3xl" /><div aria-hidden="true" className="pointer-events-none absolute -bottom-40 -right-24 size-[28rem] rounded-full bg-orange-100/70 blur-3xl dark:bg-orange-950/20" /><div className="relative w-full max-w-md">{children}</div></main>;
}
