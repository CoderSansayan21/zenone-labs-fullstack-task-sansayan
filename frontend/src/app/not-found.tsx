import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() { return <main className="flex min-h-dvh items-center justify-center bg-background px-5 text-center"><div><p className="text-sm font-semibold text-primary">TaskFlow</p><h1 className="mt-3 text-3xl font-semibold">Page not found</h1><p className="mt-2 text-muted-foreground">The page you’re looking for does not exist.</p><Button asChild className="mt-6"><Link href="/">Return home</Link></Button></div></main>; }
