import type { TaskStatus, TaskListResponse } from "@/lib/types/api";

export type BoardCaches = Partial<Record<TaskStatus, TaskListResponse | undefined>>;

export function moveTaskBetweenColumns(
  caches: BoardCaches,
  taskId: string,
  fromStatus: TaskStatus,
  toStatus: TaskStatus,
): BoardCaches {
  if (fromStatus === toStatus) return caches;

  const source = caches[fromStatus];
  const target = caches[toStatus];
  const task = source?.data.find((item) => item.id === taskId);
  if (!source || !target || !task) return caches;

  const movedTask = { ...task, status: toStatus };
  return {
    ...caches,
    [fromStatus]: {
      ...source,
      data: source.data.filter((item) => item.id !== taskId),
      meta: { ...source.meta, total: Math.max(0, source.meta.total - 1) },
    },
    [toStatus]: {
      ...target,
      data: [movedTask, ...target.data].slice(0, target.meta.limit),
      meta: { ...target.meta, total: target.meta.total + 1 },
    },
  };
}
