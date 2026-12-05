"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth/auth-provider";

export default function Home() {
  const router = useRouter();
  const { status } = useAuth();
  useEffect(() => {
    if (status === "authenticated") router.replace("/tasks");
    if (status === "unauthenticated") router.replace("/login");
  }, [router, status]);
  return <main className="flex min-h-dvh items-center justify-center bg-background px-5"><Skeleton className="h-24 w-full max-w-sm" /></main>;
}
