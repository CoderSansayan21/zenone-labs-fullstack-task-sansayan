import { Prisma } from '@prisma/client';

export const taskFields = {
  id: true, title: true, description: true, status: true, dueDate: true, createdAt: true, updatedAt: true,
} satisfies Prisma.TaskSelect;

export const taskWithOwnerFields = {
  ...taskFields,
  user: { select: { id: true, name: true, email: true } },
} satisfies Prisma.TaskSelect;

export type TaskRecord = Prisma.TaskGetPayload<{ select: typeof taskFields }>;
export type TaskRecordWithOwner = Prisma.TaskGetPayload<{ select: typeof taskWithOwnerFields }>;
export type TaskResponse = {
  id: string; title: string; description: string | null; status: TaskRecord['status']; dueDate: string | null;
  createdAt: Date; updatedAt: Date; owner?: { id: string; name: string; email: string };
};

export function dateToDateString(date: Date | null): string | null {
  return date === null ? null : date.toISOString().slice(0, 10);
}

export function dateStringToDate(value: string | null | undefined): Date | null | undefined {
  return value === undefined ? undefined : value === null ? null : new Date(`${value}T00:00:00.000Z`);
}

export function mapTask(task: TaskRecord | TaskRecordWithOwner): TaskResponse {
  const withOwner = 'user' in task && task.user !== undefined;
  return {
    id: task.id, title: task.title, description: task.description, status: task.status,
    dueDate: dateToDateString(task.dueDate), createdAt: task.createdAt, updatedAt: task.updatedAt,
    ...(withOwner ? { owner: task.user } : {}),
  };
}
