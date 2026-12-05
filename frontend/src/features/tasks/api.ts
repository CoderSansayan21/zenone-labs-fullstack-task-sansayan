import { apiFetch } from "@/lib/api/client";
import type { ListTasksParams, Task, TaskListResponse, TaskStatus } from "@/lib/types/api";

function queryString(params: ListTasksParams): string {
  const search = new URLSearchParams();
  if (params.status) search.set("status", params.status);
  if (params.search) search.set("search", params.search);
  search.set("page", String(params.page)); search.set("limit", String(params.limit));
  search.set("sortBy", params.sortBy); search.set("order", params.order);
  if (params.scope === "all") search.set("scope", "all");
  return search.toString();
}

export function listTasks(params: ListTasksParams) { return apiFetch<TaskListResponse>(`/tasks?${queryString(params)}`); }
export type TaskInput = { title: string; description?: string | null; status?: TaskStatus; dueDate?: string | null };
export function createTask(input: TaskInput) { return apiFetch<Task>("/tasks", { method: "POST", body: input }); }
export function updateTask(id: string, input: Partial<TaskInput>) { return apiFetch<Task>(`/tasks/${id}`, { method: "PUT", body: input }); }
export function deleteTask(id: string) { return apiFetch<void>(`/tasks/${id}`, { method: "DELETE" }); }
