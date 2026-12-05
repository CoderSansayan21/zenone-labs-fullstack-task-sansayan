"use client";

import { useMutation, useQueries, useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ApiError } from "@/lib/api/client";
import type { ListTasksParams, TaskListResponse, TaskStatus } from "@/lib/types/api";
import { createTask, deleteTask, listTasks, updateTask, type TaskInput } from "./api";
import { moveTaskBetweenColumns, type BoardCaches } from "./board-cache";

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
      client.setQueriesData<TaskListResponse>({ queryKey: taskQueryKeys.all }, (current) => current ? { ...current, data: current.data.map((task) => task.id === id ? { ...task, status } : task) } : current);
      return { snapshots };
    },
    onError: (_error, _variables, context) => { context?.snapshots.forEach(([key, value]) => client.setQueryData(key, value)); toast.error("Could not update the task status."); },
    onSettled: () => { void client.invalidateQueries({ queryKey: taskQueryKeys.all }); },
  });
}

export function useMoveBoardTask(shared: BoardQueryParams) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: BoardMove) => updateTask(id, { status }),
    onMutate: async ({ id, fromStatus, status }: BoardMove) => {
      await client.cancelQueries({ queryKey: taskQueryKeys.boardAll });
      const keys = BOARD_STATUSES.map((columnStatus) => {
        const params = boardListParams(shared, columnStatus);
        return { status: columnStatus, key: taskQueryKeys.board(params) };
      });
      const snapshots = keys.map(({ status, key }) => [key, client.getQueryData<TaskListResponse>(key), status] as const);
      const caches: BoardCaches = Object.fromEntries(snapshots.map(([, value, status]) => [status, value]));
      const moved = moveTaskBetweenColumns(caches, id, fromStatus, status);
      keys.forEach(({ status, key }) => client.setQueryData(key, moved[status]));
      return { snapshots };
    },
    onError: (_error, _variables, context) => {
      context?.snapshots.forEach(([key, value]) => client.setQueryData(key, value));
      toast.error("Could not move the task.");
    },
    onSettled: () => { void client.invalidateQueries({ queryKey: taskQueryKeys.all }); },
  });
}

export function useDeleteTask() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteTask(id),
    onSuccess: () => { toast.success("Task deleted"); void client.invalidateQueries({ queryKey: taskQueryKeys.all }); },
    onError: (error) => { if (error instanceof ApiError && error.status === 404) { toast.success("Task was already deleted"); void client.invalidateQueries({ queryKey: taskQueryKeys.all }); } else toast.error("Could not delete the task."); },
  });
}

