"use client";

import { useMutation, useQueries, useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ApiError } from "@/lib/api/client";
import type { ListTasksParams, Task, TaskListResponse, TaskStatus } from "@/lib/types/api";
import { createTask, deleteTask, listTasks, updateTask, type TaskInput } from "./api";

export const BOARD_STATUSES: TaskStatus[] = ["TODO", "IN_PROGRESS", "COMPLETED"];
export type BoardQueryParams = Omit<ListTasksParams, "status" | "page" | "limit">;
export type BoardMove = { id: string; fromStatus: TaskStatus; status: TaskStatus };

export const taskQueryKeys = {
  all: ["tasks"] as const,
  list: (params: ListTasksParams) => ["tasks", "list", params] as const,
  boardAll: ["tasks", "board"] as const,
  board: (params: ListTasksParams) => ["tasks", "board", params] as const,
};

export function useDebouncedValue<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => { const timer = window.setTimeout(() => setDebounced(value), delay); return () => window.clearTimeout(timer); }, [delay, value]);
  return debounced;
}

export function useTasks(params: ListTasksParams, enabled = true) {
  return useQuery({ queryKey: taskQueryKeys.list(params), queryFn: () => listTasks(params), enabled, placeholderData: keepPreviousData });
}

export function boardListParams(shared: BoardQueryParams, status: TaskStatus): ListTasksParams {
  return { ...shared, status, page: 1, limit: 50 };
}

export function useBoardTasks(shared: BoardQueryParams) {
  return useQueries({
    queries: BOARD_STATUSES.map((status) => {
      const params = boardListParams(shared, status);
      return { queryKey: taskQueryKeys.board(params), queryFn: () => listTasks(params), placeholderData: keepPreviousData };
    }),
  });
}

export function useCreateTask() {
  const client = useQueryClient();
  return useMutation({ mutationFn: (input: TaskInput) => createTask(input), onSuccess: () => { toast.success("Task created"); void client.invalidateQueries({ queryKey: taskQueryKeys.all }); } });
}

export function useUpdateTask() {
  const client = useQueryClient();
  return useMutation({ mutationFn: ({ id, input }: { id: string; input: Partial<TaskInput> }) => updateTask(id, input), onSuccess: () => { toast.success("Task updated"); void client.invalidateQueries({ queryKey: taskQueryKeys.all }); }, onError: (error) => { if (error instanceof ApiError && error.status === 404) void client.invalidateQueries({ queryKey: taskQueryKeys.all }); } });
}

export function useUpdateTaskStatus() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: TaskStatus }) => updateTask(id, { status }),
    onMutate: async ({ id, status }) => {
      await client.cancelQueries({ queryKey: taskQueryKeys.all });
      const snapshots = client.getQueriesData<TaskListResponse>({ queryKey: taskQueryKeys.all });
      const task = findCachedTask(snapshots, id);
      const fromStatus = task?.status;
      if (fromStatus) {
        snapshots.forEach(([key, current]) => {
          const params = key[2] as ListTasksParams | undefined;
          client.setQueryData(key, moveTaskInCache(current, params, task, id, fromStatus, status));
        });
      }
      return { snapshots };
    },
    onError: (_error, _variables, context) => { context?.snapshots.forEach(([key, value]) => client.setQueryData(key, value)); toast.error("Could not update the task status."); },
    onSettled: () => { void client.invalidateQueries({ queryKey: taskQueryKeys.all }); },
  });
}

export function useMoveBoardTask(shared: BoardQueryParams) {
  void shared;
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: BoardMove) => updateTask(id, { status }),
    onMutate: async ({ id, fromStatus, status }: BoardMove) => {
      await client.cancelQueries({ queryKey: taskQueryKeys.all });
      const snapshots = client.getQueriesData<TaskListResponse>({ queryKey: taskQueryKeys.all });
      const task = findCachedTask(snapshots, id);
      snapshots.forEach(([key, current]) => {
        const params = key[2] as ListTasksParams | undefined;
        client.setQueryData(key, moveTaskInCache(current, params, task, id, fromStatus, status));
      });
      return { snapshots };
    },
    onError: (_error, _variables, context) => {
      context?.snapshots.forEach(([key, value]) => client.setQueryData(key, value));
      toast.error("Could not move the task.");
    },
    onSettled: () => { void client.invalidateQueries({ queryKey: taskQueryKeys.all }); },
  });
}

function findCachedTask(snapshots: Array<[readonly unknown[], TaskListResponse | undefined]>, id: string): Task | undefined {
  for (const [, response] of snapshots) {
    const task = response?.data.find((item) => item.id === id);
    if (task) return task;
  }
  return undefined;
}

function moveTaskInCache(response: TaskListResponse | undefined, params: ListTasksParams | undefined, task: Task | undefined, id: string, fromStatus: TaskStatus, status: TaskStatus): TaskListResponse | undefined {
  if (!response) return response;
  const containsTask = response.data.some((item) => item.id === id);
  if (params?.status === fromStatus && containsTask) return removeTask(response, id);
  if (params?.status === status && task && !containsTask) {
    return { ...response, data: [{ ...task, status }, ...response.data].slice(0, response.meta.limit), meta: { ...response.meta, total: response.meta.total + 1, totalPages: Math.ceil((response.meta.total + 1) / response.meta.limit) } };
  }
  if (containsTask) return { ...response, data: response.data.map((item) => item.id === id ? { ...item, status } : item) };
  return response;
}

function removeTask(response: TaskListResponse, id: string): TaskListResponse {
  const total = Math.max(0, response.meta.total - 1);
  return { ...response, data: response.data.filter((item) => item.id !== id), meta: { ...response.meta, total, totalPages: total ? Math.ceil(total / response.meta.limit) : 0 } };
}

export function useDeleteTask() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteTask(id),
    onSuccess: () => { toast.success("Task deleted"); void client.invalidateQueries({ queryKey: taskQueryKeys.all }); },
    onError: (error) => { if (error instanceof ApiError && error.status === 404) { toast.success("Task was already deleted"); void client.invalidateQueries({ queryKey: taskQueryKeys.all }); } else toast.error("Could not delete the task."); },
  });
}

