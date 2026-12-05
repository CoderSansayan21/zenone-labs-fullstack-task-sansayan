"use client";

import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { CalendarDays, GripVertical, Pencil, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Task, TaskStatus } from "@/lib/types/api";
import { formatDueDate, isOverdue } from "../utils/date";
import { TaskStatusSelect } from "./task-status-select";

const statusStyles: Record<TaskStatus, string> = { TODO: "bg-status-todo-soft text-status-todo", IN_PROGRESS: "bg-status-progress-soft text-status-progress", COMPLETED: "bg-status-completed-soft text-status-completed" };
const statusLabels: Record<TaskStatus, string> = { TODO: "To Do", IN_PROGRESS: "In Progress", COMPLETED: "Completed" };

type TaskBoardCardProps = { task: Task; pending: boolean; onEdit: () => void; onDelete: () => void; onStatusChange: (status: TaskStatus) => void; overlay?: boolean };

export function TaskBoardCard({ task, pending, onEdit, onDelete, onStatusChange, overlay = false }: TaskBoardCardProps) {
  const draggable = useDraggable({ id: task.id, disabled: pending || overlay, data: { task, status: task.status } });
  const style = draggable.transform ? { transform: CSS.Translate.toString(draggable.transform) } : undefined;
  const overdue = isOverdue(task.dueDate, task.status);
  const ownerLabel = task.owner ? `${task.owner.name} · ${task.owner.email}` : undefined;

  // dnd-kit exposes its ref callback and drag listeners for render-time attachment.
  // eslint-disable-next-line react-hooks/refs
  return <article ref={draggable.setNodeRef} style={style} className={`rounded-card border border-border bg-surface p-4 shadow-card transition-[opacity,box-shadow] duration-150 ease-out motion-reduce:transition-none ${draggable.isDragging ? "z-10 opacity-40" : ""} ${overlay ? "rotate-2 shadow-lg" : ""}`} aria-busy={pending ? "true" : undefined}>
    {/* dnd-kit listeners are render-time props attached to the keyboard drag handle. */}
    {/* eslint-disable-next-line react-hooks/refs */}
    <div className="flex items-start justify-between gap-2"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><Badge className={statusStyles[task.status]}><span aria-hidden="true" className="mr-1.5 size-1.5 rounded-full bg-current" />{statusLabels[task.status]}</Badge>{overdue ? <Badge className="bg-danger-soft text-danger">Overdue</Badge> : null}</div><h3 className="mt-3 break-words text-base font-semibold leading-6">{task.title}</h3></div><div className="flex shrink-0 gap-1"><Button type="button" variant="ghost" size="icon" disabled={pending || overlay} aria-label={`Drag ${task.title}`} {...(!overlay ? draggable.attributes : {})} {...(!overlay ? draggable.listeners : {})}><GripVertical aria-hidden="true" className="size-4 text-muted-foreground" /></Button><Button variant="ghost" size="icon" disabled={pending} onClick={onEdit} aria-label={`Edit ${task.title}`}><Pencil aria-hidden="true" className="size-4" /></Button><Button variant="ghost" size="icon" disabled={pending} onClick={onDelete} aria-label={`Delete ${task.title}`}><Trash2 aria-hidden="true" className="size-4 text-danger" /></Button></div></div>
    {ownerLabel ? <p className="mt-2 truncate text-xs text-muted-foreground" title={ownerLabel} aria-label={`Owner: ${ownerLabel}`}>{ownerLabel}</p> : null}
    <p className="mt-2 line-clamp-2 min-h-12 text-sm leading-6 text-muted-foreground">{task.description || "No description"}</p>
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2 text-xs text-muted-foreground">{task.dueDate ? <><CalendarDays aria-hidden="true" className="size-4" /><time dateTime={task.dueDate}>{formatDueDate(task.dueDate)}</time></> : <span>No due date</span>}</div><TaskStatusSelect title={task.title} value={task.status} onChange={onStatusChange} disabled={pending} ariaLabel={`Move ${task.title} to`} /></div>
  </article>;
}
