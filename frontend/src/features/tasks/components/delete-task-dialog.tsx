"use client";

import { useDeleteTask } from "../hooks";
import type { Task } from "@/lib/types/api";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

export function DeleteTaskDialog({ task, onOpenChange }: { task: Task | null; onOpenChange: (open: boolean) => void }) {
  const deletion = useDeleteTask();
  async function confirm() { if (!task) return; try { await deletion.mutateAsync(task.id); } finally { onOpenChange(false); } }
  return <AlertDialog open={Boolean(task)} onOpenChange={onOpenChange}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Delete {task?.title}?</AlertDialogTitle><AlertDialogDescription>This task{task?.owner ? ` owned by ${task.owner.name}` : ""} will be permanently removed.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel asChild><button type="button" className="inline-flex min-h-11 items-center justify-center rounded-control border border-border px-4 text-sm font-semibold hover:bg-surface-muted">Cancel</button></AlertDialogCancel><AlertDialogAction asChild><Button className="bg-danger text-white hover:bg-danger/90" onClick={(event) => { event.preventDefault(); void confirm(); }} loading={deletion.isPending}>Delete</Button></AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>;
}
