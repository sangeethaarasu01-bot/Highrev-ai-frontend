import { apiDelete, apiGet, apiPostForm } from "@/lib/api/api-response";
import type { PublicTask, TaskStatus } from "@/lib/api/types";

export type ListTasksResult = {
  tasks: PublicTask[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export function listTasks(input: {
  workspaceId: string;
  page?: number;
  limit?: number;
  search?: string;
  status?: TaskStatus;
  salesforceConnectionId?: string;
}): Promise<ListTasksResult> {
  return apiGet<ListTasksResult>("/tasks", {
    workspaceId: input.workspaceId,
    page: input.page ?? 1,
    limit: input.limit ?? 50,
    search: input.search,
    status: input.status,
    salesforceConnectionId: input.salesforceConnectionId,
  });
}

export function fetchTask(input: {
  workspaceId: string;
  taskId: string;
}): Promise<{ task: PublicTask }> {
  return apiGet<{ task: PublicTask }>(`/tasks/${input.taskId}`, {
    workspaceId: input.workspaceId,
  });
}

export function createTask(input: {
  workspaceId: string;
  title: string;
  prompt: string;
  documents: File[];
  salesforceConnectionId?: string | null;
  onUploadProgress?: (percent: number) => void;
}): Promise<{ task: PublicTask }> {
  const formData = new FormData();
  formData.append("title", input.title);
  formData.append("prompt", input.prompt);
  if (input.salesforceConnectionId) {
    formData.append("salesforceConnectionId", input.salesforceConnectionId);
  }
  for (const file of input.documents) {
    formData.append("documents", file);
  }
  return apiPostForm<{ task: PublicTask }>(
    "/tasks",
    formData,
    { workspaceId: input.workspaceId },
    input.onUploadProgress,
  );
}

export function deleteTask(input: {
  workspaceId: string;
  taskId: string;
}): Promise<Record<string, never>> {
  return apiDelete<Record<string, never>>(`/tasks/${input.taskId}`, {
    workspaceId: input.workspaceId,
  });
}
