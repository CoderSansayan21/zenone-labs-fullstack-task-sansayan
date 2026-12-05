"use client";

import type { TaskStatus } from "@/lib/types/api";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const labels: Record<TaskStatus, string> = { TODO: "To Do", IN_PROGRESS: "In Progress", COMPLETED: "Completed" };
export function TaskStatusSelect({ title, value, onChange, disabled, ariaLabel }: { title: string; value: TaskStatus; onChange: (value: TaskStatus) => void; disabled?: boolean; ariaLabel?: string }) {
  return <Select value={value} onValueChange={(next) => onChange(next as TaskStatus)} disabled={disabled}><SelectTrigger aria-label={ariaLabel ?? `Change status for ${title}`} className="min-h-10 w-auto min-w-32 text-xs"><SelectValue /></SelectTrigger><SelectContent>{Object.entries(labels).map(([status, label]) => <SelectItem key={status} value={status}>{label}</SelectItem>)}</SelectContent></Select>;
}
