"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiClientError } from "@/lib/api-client";
import { createTask, deleteTask, listTasks } from "@/lib/api/tasks";
import type { TaskStatus } from "@/lib/api/types";

export function tasksQueryKey(
  workspaceId: string,
  filters?: { search?: string; status?: TaskStatus | "all" },
) {
  return ["tasks", workspaceId, filters?.search ?? "", filters?.status ?? "all"] as const;
}

export function useTasks(
  workspaceId: string | null,
  filters?: { search?: string; status?: TaskStatus | "all" },
) {
  const search = filters?.search?.trim() || undefined;
  const status = filters?.status && filters.status !== "all" ? filters.status : undefined;

  return useQuery({
    queryKey: workspaceId
      ? tasksQueryKey(workspaceId, { search, status: filters?.status ?? "all" })
      : ["tasks", "none"],
    queryFn: () =>
      listTasks({
        workspaceId: workspaceId!,
        search,
        status,
      }),
    enabled: Boolean(workspaceId),
  });
}

export function useCreateTaskMutation(workspaceId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: {
      title: string;
      prompt: string;
      documents: File[];
      salesforceConnectionId?: string | null;
      onUploadProgress?: (percent: number) => void;
    }) => {
      if (!workspaceId) {
        throw new ApiClientError("No workspace selected");
      }
      return createTask({
        workspaceId,
        title: input.title,
        prompt: input.prompt,
        documents: input.documents,
        salesforceConnectionId: input.salesforceConnectionId,
        onUploadProgress: input.onUploadProgress,
      });
    },
    onSuccess: async () => {
      if (workspaceId) {
        await queryClient.invalidateQueries({ queryKey: ["tasks", workspaceId] });
      }
    },
  });
}

export function useDeleteTaskMutation(workspaceId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (taskId: string) => {
      if (!workspaceId) {
        throw new ApiClientError("No workspace selected");
      }
      return deleteTask({ workspaceId, taskId });
    },
    onSuccess: async () => {
      if (workspaceId) {
        await queryClient.invalidateQueries({ queryKey: ["tasks", workspaceId] });
      }
    },
  });
}
