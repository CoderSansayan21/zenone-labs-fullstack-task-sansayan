"use client";

import { CalendarDays, Pencil, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Task, TaskStatus } from "@/lib/types/api";
import { formatDueDate, isOverdue } from "../utils/date";
import { TaskStatusSelect } from "./task-status-select";

const statusStyles: Record<TaskStatus, string> = { TODO: "bg-status-todo-soft text-status-todo", IN_PROGRESS: "bg-status-progress-soft text-status-progress", COMPLETED: "bg-status-completed-soft text-status-completed" };
const statusLabels: Record<TaskStatus, string> = { TODO: "To Do", IN_PROGRESS: "In Progress", COMPLETED: "Completed" };

export function TaskCard({ task, pending, onEdit, onDelete, onStatusChange }: { task: Task; pending: boolean; onEdit: () => void; onDelete: () => void; onStatusChange: (status: TaskStatus) => void }) {
  const overdue = isOverdue(task.dueDate, task.status);
  return <article className="group flex min-h-56 flex-col rounded-card border border-border/80 bg-surface p-5 shadow-card transition-[transform,box-shadow,opacity] duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-primary/10 motion-reduce:transition-none" aria-busy={pending ? "true" : undefined}>
    <div className="flex items-start justify-between gap-3"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><Badge className={statusStyles[task.status]}><span aria-hidden="true" className="mr-1.5 size-1.5 rounded-full bg-current" />{statusLabels[task.status]}</Badge>{overdue ? <Badge className="bg-danger-soft text-danger">Overdue</Badge> : null}</div><h2 className="mt-3 line-clamp-2 break-words text-lg font-semibold leading-6">{task.title}</h2></div><div className="flex shrink-0 gap-1"><Button variant="ghost" size="icon" disabled={pending} onClick={onEdit} aria-label={`Edit ${task.title}`}><Pencil aria-hidden="true" className="size-4" /></Button><Button variant="ghost" size="icon" disabled={pending} onClick={onDelete} aria-label={`Delete ${task.title}`}><Trash2 aria-hidden="true" className="size-4 text-danger" /></Button></div></div>
    {task.owner ? <p className="mt-2 truncate text-xs text-muted-foreground" title={`${task.owner.name} · ${task.owner.email}`} aria-label={`Owner: ${task.owner.name}, ${task.owner.email}`}>{task.owner.name} · {task.owner.email}</p> : null}<p className="mt-3 line-clamp-3 min-h-[4.5rem] text-sm leading-6 text-muted-foreground">{task.description || "No description"}</p>
    <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-5"><div className="flex items-center gap-2 text-sm text-muted-foreground">{task.dueDate ? <><CalendarDays aria-hidden="true" className="size-4" /><time dateTime={task.dueDate}>{formatDueDate(task.dueDate)}</time></> : <span>No due date</span>}</div><TaskStatusSelect title={task.title} value={task.status} onChange={onStatusChange} disabled={pending} /></div>
  </article>;
}
