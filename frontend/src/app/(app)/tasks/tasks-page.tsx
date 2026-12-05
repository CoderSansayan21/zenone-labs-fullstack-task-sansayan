"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { LayoutGrid, List, Plus, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TaskFilters } from "@/features/tasks/components/task-filters";
import { TaskList } from "@/features/tasks/components/task-list";
import { TaskListSkeleton } from "@/features/tasks/components/task-list-skeleton";
import { TaskEmptyState } from "@/features/tasks/components/task-empty-state";
import { TaskPagination } from "@/features/tasks/components/task-pagination";
import { TaskFormDialog } from "@/features/tasks/components/task-form-dialog";
import { DeleteTaskDialog } from "@/features/tasks/components/delete-task-dialog";
import { TaskBoard } from "@/features/tasks/components/task-board";
import { useTasks, useUpdateTaskStatus } from "@/features/tasks/hooks";
import { parseTaskSearchParams, serializeTaskSearchParams, TASK_PAGE_SIZE, type TaskListState } from "@/features/tasks/search-params";
import type { Task, TaskStatus } from "@/lib/types/api";
import { ApiError } from "@/lib/api/client";
import { useAuth } from "@/lib/auth/auth-provider";
import { toast } from "sonner";

function ViewToggle({ view, onChange }: { view: TaskListState["view"]; onChange: (view: TaskListState["view"]) => void }) {
  return <div className="inline-flex rounded-control border border-border bg-surface p-1" role="group" aria-label="Task view">
    <button type="button" aria-pressed={view === "list"} onClick={() => onChange("list")} className={`inline-flex min-h-10 items-center gap-2 rounded-control px-3 text-sm font-medium transition-colors motion-reduce:transition-none ${view === "list" ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-surface-muted"}`}><List aria-hidden="true" className="size-4" />List</button>
    <button type="button" aria-pressed={view === "board"} onClick={() => onChange("board")} className={`inline-flex min-h-10 items-center gap-2 rounded-control px-3 text-sm font-medium transition-colors motion-reduce:transition-none ${view === "board" ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-surface-muted"}`}><LayoutGrid aria-hidden="true" className="size-4" />Board</button>
  </div>;
}

function TasksContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const parsedState = parseTaskSearchParams(searchParams);
  const isAdmin = user?.role === "ADMIN";
  const state = isAdmin ? parsedState : { ...parsedState, scope: "mine" as const };
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [deleting, setDeleting] = useState<Task | null>(null);
  const [createStatus, setCreateStatus] = useState<TaskStatus>("TODO");
  const tasksQuery = useTasks({ status: state.status, search: state.search, page: state.page, limit: TASK_PAGE_SIZE, sortBy: state.sortBy, order: state.order, scope: state.scope }, state.view === "list");
  const statusMutation = useUpdateTaskStatus();
  const { status, search, page, sortBy, order, scope, view } = state;

  const updateUrl = useCallback((next: Partial<TaskListState>) => {
    const nextState: TaskListState = { status, search, page, sortBy, order, scope, view, ...next };
    const query = serializeTaskSearchParams(nextState);
    router.replace(query ? `${pathname}?${query}` : pathname);
  }, [order, page, pathname, router, scope, search, sortBy, status, view]);
  const clearFilters = useCallback(() => updateUrl({ status: undefined, search: undefined, page: 1, sortBy: "createdAt", order: "desc" }), [updateUrl]);

  useEffect(() => { if (!isAdmin && parsedState.scope === "all") updateUrl({ scope: "mine", page: 1 }); }, [isAdmin, parsedState.scope, updateUrl]);
  useEffect(() => { if (tasksQuery.error instanceof ApiError && tasksQuery.error.status === 403 && state.scope === "all") { toast.error("Only admins can view all tasks."); updateUrl({ scope: "mine", page: 1 }); } }, [state.scope, tasksQuery.error, updateUrl]);
  useEffect(() => { if (state.view !== "list") return; const totalPages = tasksQuery.data?.meta.totalPages ?? 0; if (totalPages > 0 && state.page > totalPages) updateUrl({ page: totalPages }); else if (totalPages === 0 && state.page > 1 && !tasksQuery.isFetching) updateUrl({ page: state.page - 1 }); }, [state.page, state.view, tasksQuery.data?.meta.totalPages, tasksQuery.isFetching, updateUrl]);

  const openCreate = (statusForNewTask: TaskStatus = "TODO") => { setEditing(null); setCreateStatus(statusForNewTask); setFormOpen(true); };
  const openEdit = (task: Task) => { setEditing(task); setFormOpen(true); };
  const onStatusChange = (task: Task, nextStatus: TaskStatus) => { if (task.status !== nextStatus) statusMutation.mutate({ id: task.id, status: nextStatus }); };
  const total = tasksQuery.data?.meta.total ?? 0;
  const data = tasksQuery.data?.data ?? [];
  const first = total === 0 ? 0 : (state.page - 1) * TASK_PAGE_SIZE + 1;
  const last = Math.min(state.page * TASK_PAGE_SIZE, total);
  const filtered = Boolean(state.status || state.search);

  return <div className="space-y-8">
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div><p className="text-sm font-medium text-primary">Your workspace</p><h1 className="mt-1 text-3xl font-semibold tracking-tight">{state.scope === "all" ? "All tasks" : "My tasks"}</h1><p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">Keep the next step visible, focused, and moving forward.</p></div>
      <div className="flex flex-wrap items-center gap-3"><ViewToggle view={state.view} onChange={(nextView) => updateUrl({ view: nextView, page: 1 })} /><Button onClick={() => openCreate()}><Plus aria-hidden="true" className="size-4" />Add task</Button></div>
    </div>
    <TaskFilters state={state} isAdmin={isAdmin} showStatus={state.view === "list"} onChange={updateUrl} />
    {state.view === "board" ? <TaskBoard shared={{ search: state.search, sortBy: state.sortBy, order: state.order, scope: state.scope }} onCreate={openCreate} onEdit={openEdit} onDelete={setDeleting} /> : <>
      {tasksQuery.isFetching && tasksQuery.data ? <div className="flex items-center gap-2 text-sm text-muted-foreground" role="status"><RefreshCw aria-hidden="true" className="size-4 animate-spin motion-reduce:animate-none" />Updating task list...</div> : null}
      {tasksQuery.isPending ? <TaskListSkeleton /> : tasksQuery.isError ? <div className="rounded-card border border-danger/30 bg-danger-soft p-8 text-center"><h2 className="text-lg font-semibold text-danger">Couldn&apos;t load your tasks</h2><p className="mt-2 text-sm text-danger">Please check your connection and try again.</p><Button variant="secondary" className="mt-5" onClick={() => void tasksQuery.refetch()}>Retry</Button></div> : data.length ? <>
        <div aria-live="polite" className="text-sm text-muted-foreground">Showing {first}-{last} of {total} tasks</div><TaskList tasks={data} pendingId={statusMutation.isPending ? statusMutation.variables?.id ?? null : null} onEdit={openEdit} onDelete={setDeleting} onStatusChange={onStatusChange} /><TaskPagination page={state.page} totalPages={tasksQuery.data?.meta.totalPages ?? 0} onChange={(nextPage) => updateUrl({ page: nextPage })} />
      </> : <><div aria-live="polite" className="text-sm text-muted-foreground">Showing 0-0 of 0 tasks</div><TaskEmptyState filtered={filtered} onAction={filtered ? clearFilters : () => openCreate()} /></>}
    </>}
    <TaskFormDialog open={formOpen} onOpenChange={setFormOpen} task={editing} defaultStatus={createStatus} />
    <DeleteTaskDialog task={deleting} onOpenChange={(open) => { if (!open) setDeleting(null); }} />
  </div>;
}

export default function TasksPage() { return <Suspense fallback={<TaskListSkeleton />}><TasksContent /></Suspense>; }
