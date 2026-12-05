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
  return <main className="flex min-h-dvh items-center justify-center bg-background px-5 py-8 sm:px-8"><div className="w-full max-w-md">{children}</div></main>;
}
