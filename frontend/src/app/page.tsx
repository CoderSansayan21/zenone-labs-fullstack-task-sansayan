// TEMPORARY: replaced when the real UI is built
import { HealthStatus } from "@/components/health-status";

export default function Home() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-5 py-8 text-foreground sm:px-8 lg:px-12">
      <section className="w-full max-w-xl text-center">
        <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-primary">
          Task management, simplified
        </p>
        <h1 className="text-4xl font-bold tracking-[-0.04em] text-foreground sm:text-5xl">
          TaskFlow
        </h1>
        <p className="mx-auto mt-4 max-w-md text-base leading-7 text-muted-foreground">
          A focused workspace for turning open loops into clear next steps.
        </p>
        <HealthStatus />
      </section>
    </main>
  );
}
