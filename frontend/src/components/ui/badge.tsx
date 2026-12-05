import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function Badge({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return <span className={cn("inline-flex min-h-7 items-center rounded-full border border-border bg-surface-muted px-2.5 text-xs font-semibold text-foreground", className)} {...props} />;
}
