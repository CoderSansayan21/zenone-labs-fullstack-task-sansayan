"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Plus, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TaskFilters } from "@/features/tasks/components/task-filters";
import { TaskList } from "@/features/tasks/components/task-list";
import { TaskListSkeleton } from "@/features/tasks/components/task-list-skeleton";
import { TaskEmptyState } from "@/features/tasks/components/task-empty-state";
import { TaskPagination } from "@/features/tasks/components/task-pagination";
import { TaskFormDialog } from "@/features/tasks/components/task-form-dialog";
import { DeleteTaskDialog } from "@/features/tasks/components/delete-task-dialog";
import { useTasks, useUpdateTaskStatus } from "@/features/tasks/hooks";
import { parseTaskSearchParams, serializeTaskSearchParams, TASK_PAGE_SIZE, type TaskListState } from "@/features/tasks/search-params";
import type { Task, TaskStatus } from "@/lib/types/api";
import { ApiError } from "@/lib/api/client";
import { useAuth } from "@/lib/auth/auth-provider";
import { toast } from "sonner";

function TasksContent() {
  const router = useRouter(); const pathname = usePathname(); const searchParams = useSearchParams(); const { user } = useAuth();
  const parsedState = parseTaskSearchParams(searchParams);
  const isAdmin = user?.role === "ADMIN";
  const state = isAdmin ? parsedState : { ...parsedState, scope: "mine" as const };
  const [formOpen, setFormOpen] = useState(false); const [editing, setEditing] = useState<Task | null>(null); const [deleting, setDeleting] = useState<Task | null>(null);
  const tasksQuery = useTasks({ ...state, limit: TASK_PAGE_SIZE });
  const statusMutation = useUpdateTaskStatus();
  const { status, search, page, sortBy, order, scope } = state;
  const updateUrl = useCallback((next: Partial<TaskListState>) => { const nextState = { status, search, page, sortBy, order, scope, ...next }; const query = serializeTaskSearchParams(nextState); router.replace(query ? `${pathname}?${query}` : pathname); }, [order, page, pathname, router, scope, search, sortBy, status]);
  const clearFilters = useCallback(() => updateUrl({ status: undefined, search: undefined, page: 1, sortBy: "createdAt", order: "desc" }), [updateUrl]);

  useEffect(() => { if (!isAdmin && parsedState.scope === "all") updateUrl({ scope: "mine", page: 1 }); }, [isAdmin, parsedState.scope, updateUrl]);
  useEffect(() => { if (tasksQuery.error instanceof ApiError && tasksQuery.error.status === 403 && state.scope === "all") { toast.error("Only admins can view all tasks."); updateUrl({ scope: "mine", page: 1 }); } }, [state.scope, tasksQuery.error, updateUrl]);

  useEffect(() => { const totalPages = tasksQuery.data?.meta.totalPages ?? 0; if (totalPages > 0 && state.page > totalPages) updateUrl({ page: totalPages }); else if (totalPages === 0 && state.page > 1 && !tasksQuery.isFetching) updateUrl({ page: state.page - 1 }); }, [state.page, tasksQuery.data?.meta.totalPages, tasksQuery.isFetching, updateUrl]);
  const openCreate = () => { setEditing(null); setFormOpen(true); };
  const openEdit = (task: Task) => { setEditing(task); setFormOpen(true); };
  const onStatusChange = (task: Task, status: TaskStatus) => { statusMutation.mutate({ id: task.id, status }); };
  const total = tasksQuery.data?.meta.total ?? 0; const data = tasksQuery.data?.data ?? []; const first = total === 0 ? 0 : (state.page - 1) * TASK_PAGE_SIZE + 1; const last = Math.min(state.page * TASK_PAGE_SIZE, total); const filtered = Boolean(state.status || state.search);
  return <div className="space-y-8"><div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-sm font-medium text-primary">Your workspace</p><h1 className="mt-1 text-3xl font-semibold tracking-tight">{state.scope === "all" ? "All tasks" : "My tasks"}</h1><p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">Keep the next step visible, focused, and moving forward.</p></div><Button onClick={openCreate}><Plus aria-hidden="true" className="size-4" />Add task</Button></div><TaskFilters state={state} isAdmin={isAdmin} onChange={updateUrl} />{tasksQuery.isFetching && tasksQuery.data ? <div className="flex items-center gap-2 text-sm text-muted-foreground" role="status"><RefreshCw aria-hidden="true" className="size-4 animate-spin motion-reduce:animate-none" />Updating task list…</div> : null}{tasksQuery.isPending ? <TaskListSkeleton /> : tasksQuery.isError ? <div className="rounded-card border border-danger/30 bg-danger-soft p-8 text-center"><h2 className="text-lg font-semibold text-danger">Couldn’t load your tasks</h2><p className="mt-2 text-sm text-danger">Please check your connection and try again.</p><Button variant="secondary" className="mt-5" onClick={() => void tasksQuery.refetch()}>Retry</Button></div> : data.length ? <><div aria-live="polite" className="text-sm text-muted-foreground">Showing {first}–{last} of {total} tasks</div><TaskList tasks={data} pendingId={statusMutation.isPending ? statusMutation.variables?.id ?? null : null} onEdit={openEdit} onDelete={setDeleting} onStatusChange={onStatusChange} /><TaskPagination page={state.page} totalPages={tasksQuery.data?.meta.totalPages ?? 0} onChange={(page) => updateUrl({ page })} /></> : <><div aria-live="polite" className="text-sm text-muted-foreground">Showing 0–0 of 0 tasks</div><TaskEmptyState filtered={filtered} onAction={filtered ? clearFilters : openCreate} /></>}<TaskFormDialog open={formOpen} onOpenChange={setFormOpen} task={editing} /><DeleteTaskDialog task={deleting} onOpenChange={(open) => { if (!open) setDeleting(null); }} /></div>;
}

export default function TasksPage() { return <Suspense fallback={<TaskListSkeleton />}><TasksContent /></Suspense>; }
