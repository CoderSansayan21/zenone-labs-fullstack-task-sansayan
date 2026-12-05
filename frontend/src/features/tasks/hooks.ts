"use client";

import { useMutation, useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ApiError } from "@/lib/api/client";
import type { ListTasksParams, TaskListResponse, TaskStatus } from "@/lib/types/api";
import { createTask, deleteTask, listTasks, updateTask, type TaskInput } from "./api";

export const taskQueryKeys = {
  all: ["tasks"] as const,
  list: (params: ListTasksParams) => ["tasks", "list", params] as const,
};

export function useDebouncedValue<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => { const timer = window.setTimeout(() => setDebounced(value), delay); return () => window.clearTimeout(timer); }, [delay, value]);
  return debounced;
}

export function useTasks(params: ListTasksParams) {
  return useQuery({ queryKey: taskQueryKeys.list(params), queryFn: () => listTasks(params), placeholderData: keepPreviousData });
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

export function useDeleteTask() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteTask(id),
    onSuccess: () => { toast.success("Task deleted"); void client.invalidateQueries({ queryKey: taskQueryKeys.all }); },
    onError: (error) => { if (error instanceof ApiError && error.status === 404) { toast.success("Task was already deleted"); void client.invalidateQueries({ queryKey: taskQueryKeys.all }); } else toast.error("Could not delete the task."); },
  });
}

