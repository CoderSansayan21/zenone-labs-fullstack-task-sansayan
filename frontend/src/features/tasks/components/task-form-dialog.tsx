"use client";

import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { ApiError } from "@/lib/api/client";
import type { Task, TaskStatus } from "@/lib/types/api";
import { useCreateTask, useUpdateTask } from "../hooks";
import { taskFormSchema, type TaskFormValues } from "../schemas";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

const statusLabels: Record<TaskStatus, string> = { TODO: "To Do", IN_PROGRESS: "In Progress", COMPLETED: "Completed" };
const blankValues: TaskFormValues = { title: "", description: null, status: "TODO", dueDate: null };

export function TaskFormDialog({ open, onOpenChange, task, defaultStatus = "TODO" }: { open: boolean; onOpenChange: (open: boolean) => void; task: Task | null; defaultStatus?: TaskStatus }) {
  const editing = Boolean(task);
  const create = useCreateTask();
  const update = useUpdateTask();
  const [serverErrors, setServerErrors] = useState<string[]>([]);
  const form = useForm<TaskFormValues>({ resolver: zodResolver(taskFormSchema), defaultValues: blankValues, shouldFocusError: true });
  const description = useWatch({ control: form.control, name: "description" }) ?? "";
  const selectedStatus = useWatch({ control: form.control, name: "status" });
  const selectedDueDate = useWatch({ control: form.control, name: "dueDate" });
  useEffect(() => { if (!open) return; const timer = window.setTimeout(() => { form.reset(task ? { title: task.title, description: task.description, status: task.status, dueDate: task.dueDate } : { ...blankValues, status: defaultStatus }); setServerErrors([]); }, 0); return () => window.clearTimeout(timer); }, [defaultStatus, form, open, task]);

  async function submit(values: TaskFormValues) {
    setServerErrors([]);
    try {
      if (task) {
        const changed: Partial<{ title: string; description: string | null; status: TaskStatus; dueDate: string | null }> = {};
        if (form.formState.dirtyFields.title) changed.title = values.title;
        if (form.formState.dirtyFields.description) changed.description = values.description?.trim() || null;
        if (form.formState.dirtyFields.status) changed.status = values.status;
        if (form.formState.dirtyFields.dueDate) changed.dueDate = values.dueDate || null;
        if (Object.keys(changed).length) await update.mutateAsync({ id: task.id, input: changed });
      } else {
        const input = { title: values.title, ...(values.description?.trim() ? { description: values.description.trim() } : {}), ...(values.status !== "TODO" ? { status: values.status } : {}), ...(values.dueDate ? { dueDate: values.dueDate } : {}) };
        await create.mutateAsync(input);
      }
      onOpenChange(false);
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) { toast.error("This task no longer exists"); onOpenChange(false); return; }
      setServerErrors(error instanceof ApiError ? error.messages : ["Could not save the task. Please try again."]);
    }
  }
  const pending = create.isPending || update.isPending;
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent><DialogHeader><DialogTitle>{editing ? "Edit task" : "Create task"}</DialogTitle><DialogDescription>{editing ? "Update the details for this task." : "Capture the next clear step."}</DialogDescription>{task?.owner ? <p className="text-xs text-muted-foreground">Editing {task.owner.name}&apos;s task</p> : null}</DialogHeader><form className="mt-6 space-y-5" onSubmit={form.handleSubmit(submit)} noValidate>{serverErrors.length ? <div role="alert" className="rounded-control border border-danger/30 bg-danger-soft p-3 text-sm leading-6 text-danger"><ul className="list-disc space-y-1 pl-5">{serverErrors.map((error) => <li key={error}>{error}</li>)}</ul></div> : null}<div className="space-y-2"><Label htmlFor="task-title">Title</Label><Input id="task-title" autoFocus aria-invalid={Boolean(form.formState.errors.title)} aria-describedby={form.formState.errors.title ? "task-title-error" : undefined} {...form.register("title")} />{form.formState.errors.title ? <p id="task-title-error" className="text-sm text-danger">{form.formState.errors.title.message}</p> : null}</div><div className="space-y-2"><div className="flex items-center justify-between gap-3"><Label htmlFor="task-description">Description</Label><span className="text-xs text-muted-foreground" aria-live="polite">{description.length}/1000</span></div><Textarea id="task-description" maxLength={1000} aria-invalid={Boolean(form.formState.errors.description)} aria-describedby={form.formState.errors.description ? "task-description-error" : undefined} {...form.register("description")} />{form.formState.errors.description ? <p id="task-description-error" className="text-sm text-danger">{form.formState.errors.description.message}</p> : null}</div><div className="space-y-2"><Label htmlFor="task-status">Status</Label><Select value={selectedStatus} onValueChange={(value) => form.setValue("status", value as TaskStatus, { shouldDirty: true })}><SelectTrigger id="task-status" aria-invalid={Boolean(form.formState.errors.status)}><SelectValue /></SelectTrigger><SelectContent>{Object.entries(statusLabels).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent></Select></div><div className="space-y-2"><Label htmlFor="task-due-date">Due date</Label><div className="flex gap-2"><Input id="task-due-date" type="date" aria-invalid={Boolean(form.formState.errors.dueDate)} aria-describedby={form.formState.errors.dueDate ? "task-due-date-error" : undefined} {...form.register("dueDate")} /><Button type="button" variant="secondary" onClick={() => form.setValue("dueDate", null, { shouldDirty: true })} disabled={!selectedDueDate} aria-label="Clear due date">Clear</Button></div>{form.formState.errors.dueDate ? <p id="task-due-date-error" className="text-sm text-danger">{form.formState.errors.dueDate.message}</p> : null}</div><DialogFooter><DialogClose asChild><Button type="button" variant="secondary" disabled={pending}>Cancel</Button></DialogClose><Button type="submit" loading={pending}>{editing ? "Save changes" : "Create task"}</Button></DialogFooter></form></DialogContent></Dialog>;
}
