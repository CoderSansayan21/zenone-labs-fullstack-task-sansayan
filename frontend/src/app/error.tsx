"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) { void error; return <main className="flex min-h-dvh items-center justify-center bg-background px-5 text-center"><div><p className="text-sm font-semibold text-danger">Something went wrong</p><h1 className="mt-3 text-3xl font-semibold">We couldn’t load this page.</h1><p className="mt-2 text-muted-foreground">Try again, or return to TaskFlow.</p><Button className="mt-6" onClick={reset}>Try again</Button></div></main>; }
