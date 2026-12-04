// TEMPORARY: replaced when the real UI is built
"use client";

import { useEffect, useState } from "react";
import { API_URL } from "@/lib/config";

type HealthState = "checking" | "ok" | "unavailable";

const statusContent: Record<HealthState, { label: string; description: string; tone: string }> = {
  checking: {
    label: "Checking API...",
    description: "Connecting to the TaskFlow service.",
    tone: "bg-info-soft text-info",
  },
  ok: {
    label: "API: ok",
    description: "The TaskFlow service is ready.",
    tone: "bg-success-soft text-success",
  },
  unavailable: {
    label: "API: unavailable",
    description: "The service could not be reached right now.",
    tone: "bg-danger-soft text-danger",
  },
};

export function HealthStatus() {
  const [healthState, setHealthState] = useState<HealthState>("checking");

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function checkHealth() {
      try {
        const response = await fetch(`${API_URL}/health`, {
          signal: controller.signal,
        });
        if (!response.ok) {
          throw new Error("Health check failed");
        }

        const data: unknown = await response.json();
        if (
          typeof data !== "object" ||
          data === null ||
          !("status" in data) ||
          data.status !== "ok"
        ) {
          throw new Error("Health check failed");
        }

        if (active) {
          setHealthState("ok");
        }
      } catch {
        if (active && !controller.signal.aborted) {
          setHealthState("unavailable");
        }
      }
    }

    void checkHealth();

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  const content = statusContent[healthState];

  return (
    <div className="mx-auto mt-10 max-w-sm rounded-card border border-border bg-surface p-5 text-left shadow-card sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-foreground">Service status</p>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">{content.description}</p>
        </div>
        <span
          className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full px-3 text-xs font-semibold ${content.tone}`}
          role="status"
          aria-live="polite"
        >
          <span
            className={`size-2 rounded-full bg-current ${healthState === "checking" ? "motion-safe:animate-status-pulse" : ""}`}
            aria-hidden="true"
          />
          {content.label}
        </span>
      </div>
    </div>
  );
}
