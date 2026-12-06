"use client";

import { DndContext, DragOverlay, KeyboardSensor, PointerSensor, TouchSensor, closestCenter, pointerWithin, useDroppable, useSensor, useSensors, type CollisionDetection, type DragEndEvent, type DragStartEvent } from "@dnd-kit/core";
import { Plus, RefreshCw } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { Task, TaskStatus } from "@/lib/types/api";
import { BOARD_STATUSES, useBoardTasks, useMoveBoardTask, type BoardQueryParams } from "../hooks";
import { TaskBoardCard } from "./task-board-card";

const columns: Array<{ status: TaskStatus; title: string }> = [{ status: "TODO", title: "To Do" }, { status: "IN_PROGRESS", title: "In Progress" }, { status: "COMPLETED", title: "Completed" }];

type TaskBoardProps = { shared: BoardQueryParams; onCreate: (status: TaskStatus) => void; onEdit: (task: Task) => void; onDelete: (task: Task) => void };

function statusFromId(id: string | number): TaskStatus | undefined { return BOARD_STATUSES.includes(id as TaskStatus) ? id as TaskStatus : undefined; }

const columnCollisionDetection: CollisionDetection = (args) => {
  const pointerCollisions = pointerWithin(args);
  return pointerCollisions.length ? pointerCollisions : closestCenter(args);
};

function TaskBoardColumn({ status, title, tasks, total, pendingId, onCreate, onEdit, onDelete, onStatusChange }: { status: TaskStatus; title: string; tasks: Task[]; total: number; pendingId: string | null; onCreate: () => void; onEdit: (task: Task) => void; onDelete: (task: Task) => void; onStatusChange: (task: Task, status: TaskStatus) => void }) {
  const { isOver, setNodeRef } = useDroppable({ id: status });
  return <section className="w-[85vw] min-w-[85vw] shrink-0 snap-start md:w-auto md:min-w-0" aria-labelledby={`board-column-${status}`}><div className={`rounded-card border bg-surface p-3 transition-colors duration-150 motion-reduce:transition-none ${isOver ? "border-primary bg-primary/5" : "border-border"}`}><header className="flex items-center justify-between gap-3 border-b border-border pb-3"><div className="min-w-0"><h2 id={`board-column-${status}`} className="truncate text-base font-semibold">{title} <span className="text-sm font-normal text-muted-foreground">({total})</span></h2>{total > 50 ? <p className="mt-1 text-xs text-muted-foreground">Showing the first 50 of {total}. Use search to narrow down.</p> : null}</div><Button type="button" variant="ghost" size="icon" onClick={onCreate} aria-label={`Add task to ${title}`}><Plus aria-hidden="true" className="size-5" /></Button></header><div ref={setNodeRef} className={`mt-3 min-h-40 space-y-3 rounded-control ${tasks.length ? "" : "border border-dashed border-border p-3"}`}>{tasks.length ? tasks.map((task) => <TaskBoardCard key={task.id} task={task} pending={pendingId === task.id} onEdit={() => onEdit(task)} onDelete={() => onDelete(task)} onStatusChange={(nextStatus) => onStatusChange(task, nextStatus)} />) : <p className="flex min-h-32 items-center justify-center text-center text-sm text-muted-foreground">No tasks here</p>}</div></div></section>;
}

export function TaskBoard({ shared, onCreate, onEdit, onDelete }: TaskBoardProps) {
  const queries = useBoardTasks(shared);
  const move = useMoveBoardTask(shared);
  const [activeId, setActiveId] = useState<string | null>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }), useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }), useSensor(KeyboardSensor));
  const byStatus = new Map(BOARD_STATUSES.map((status, index) => [status, queries[index]]));
  const activeTask = activeId ? queries.flatMap((query) => query.data?.data ?? []).find((task) => task.id === activeId) : undefined;
  const pendingId = move.isPending ? move.variables?.id ?? null : null;
  const hasError = queries.some((query) => query.isError);
  const isLoading = queries.some((query) => query.isPending && !query.data);
  const retry = () => { queries.forEach((query) => void query.refetch()); };
  const onDragStart = ({ active }: DragStartEvent) => setActiveId(String(active.id));
  const onDragEnd = ({ active, over }: DragEndEvent) => { setActiveId(null); if (!over || pendingId === String(active.id)) return; const task = queries.flatMap((query) => query.data?.data ?? []).find((item) => item.id === active.id); const nextStatus = statusFromId(over.id); if (task && nextStatus && nextStatus !== task.status) move.mutate({ id: task.id, fromStatus: task.status, status: nextStatus }); };
  const announcements = { onDragStart: ({ active }: { active: { id: string | number } }) => { const task = queries.flatMap((query) => query.data?.data ?? []).find((item) => item.id === active.id); return task ? `Picked up task ${task.title}` : undefined; }, onDragOver: ({ over }: { over: { id: string | number } | null }) => { const status = over ? statusFromId(over.id) : undefined; return status ? `Moved to ${columns.find((column) => column.status === status)?.title}` : undefined; }, onDragEnd: ({ over }: { over: { id: string | number } | null }) => { const status = over ? statusFromId(over.id) : undefined; return status ? `Moved to ${columns.find((column) => column.status === status)?.title}` : "Dropped task"; }, onDragCancel: () => "Cancelled dragging" };

  if (isLoading) return <TaskBoardSkeleton />;
  if (hasError) return <div className="rounded-card border border-danger/30 bg-danger-soft p-8 text-center"><h2 className="text-lg font-semibold text-danger">Couldn&apos;t load the board</h2><p className="mt-2 text-sm text-danger">Please check your connection and try again.</p><Button variant="secondary" className="mt-5" onClick={retry}><RefreshCw aria-hidden="true" className="size-4" />Retry</Button></div>;

  return <DndContext sensors={sensors} collisionDetection={columnCollisionDetection} accessibility={{ announcements }} onDragStart={onDragStart} onDragEnd={onDragEnd} onDragCancel={() => setActiveId(null)}><div className="overscroll-x-contain overflow-x-auto pb-3 md:overflow-visible"><div className="flex snap-x snap-mandatory gap-4 md:grid md:grid-cols-3 md:gap-5">{columns.map(({ status, title }) => { const query = byStatus.get(status); const data = query?.data; return <TaskBoardColumn key={status} status={status} title={title} tasks={data?.data ?? []} total={data?.meta.total ?? 0} pendingId={pendingId} onCreate={() => onCreate(status)} onEdit={onEdit} onDelete={onDelete} onStatusChange={(task, nextStatus) => { if (task.status !== nextStatus) move.mutate({ id: task.id, fromStatus: task.status, status: nextStatus }); }} />; })}</div></div><DragOverlay dropAnimation={null}>{activeTask ? <div className="w-[min(85vw,22rem)]"><TaskBoardCard task={activeTask} pending={false} onEdit={() => undefined} onDelete={() => undefined} onStatusChange={() => undefined} overlay /></div> : null}</DragOverlay></DndContext>;
}

function TaskBoardSkeleton() { return <div className="flex gap-4 overflow-hidden md:grid md:grid-cols-3 md:gap-5">{columns.map(({ status }) => <div key={status} className="min-w-[85vw] rounded-card border border-border bg-surface p-4 md:min-w-0"><div className="h-7 w-32 animate-pulse rounded-control bg-surface-muted motion-reduce:animate-none" /><div className="mt-4 space-y-3">{[1, 2, 3].map((item) => <div key={item} className="h-36 animate-pulse rounded-card bg-surface-muted motion-reduce:animate-none" />)}</div></div>)}</div>; }
