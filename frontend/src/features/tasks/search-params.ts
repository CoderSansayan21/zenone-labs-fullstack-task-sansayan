import type { ListTasksParams, TaskStatus } from "@/lib/types/api";

export const TASK_PAGE_SIZE = 9;
export type TaskSortBy = ListTasksParams["sortBy"];
export type TaskOrder = ListTasksParams["order"];
export type TaskView = "list" | "board";
export type TaskListState = Omit<ListTasksParams, "limit"> & { view: TaskView };

const statuses: TaskStatus[] = ["TODO", "IN_PROGRESS", "COMPLETED"];
const sortByValues: TaskSortBy[] = ["createdAt", "dueDate", "title"];
const orderValues: TaskOrder[] = ["asc", "desc"];
const scopeValues: ListTasksParams["scope"][] = ["mine", "all"];
const viewValues: TaskView[] = ["list", "board"];
const isOneOf = <T extends string>(value: string | null, values: T[]): value is T => value !== null && values.includes(value as T);

export function parseTaskSearchParams(params: URLSearchParams): TaskListState {
  const rawPage = Number(params.get("page"));
  const statusParam = params.get("status");
  const sortParam = params.get("sortBy");
  const orderParam = params.get("order");
  const scopeParam = params.get("scope");
  const viewParam = params.get("view");
  return {
    status: isOneOf(statusParam, statuses) ? statusParam : undefined,
    search: params.get("search")?.trim() || undefined,
    page: Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1,
    sortBy: isOneOf(sortParam, sortByValues) ? sortParam : "createdAt",
    order: isOneOf(orderParam, orderValues) ? orderParam : "desc",
    scope: isOneOf(scopeParam, scopeValues) ? scopeParam : "mine",
    view: isOneOf(viewParam, viewValues) ? viewParam : "list",
  };
}

export function serializeTaskSearchParams(state: TaskListState): string {
  const params = new URLSearchParams();
  if (state.status) params.set("status", state.status);
  if (state.search) params.set("search", state.search);
  if (state.page > 1) params.set("page", String(state.page));
  if (state.sortBy !== "createdAt") params.set("sortBy", state.sortBy);
  if (state.order !== "desc") params.set("order", state.order);
  if (state.scope === "all") params.set("scope", "all");
  if (state.view === "board") params.set("view", "board");
  return params.toString();
}
