import { apiDelete, apiGet, apiGetBlob, apiPatch, apiPostForm } from "@/lib/api/api-response";
import type { PublicProject } from "@/lib/api/types";

export type ListProjectsResult = {
  projects: PublicProject[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export function listProjects(input: {
  workspaceId: string;
  page?: number;
  limit?: number;
}): Promise<ListProjectsResult> {
  return apiGet<ListProjectsResult>("/projects", {
    workspaceId: input.workspaceId,
    page: input.page ?? 1,
    limit: input.limit ?? 20,
  });
}

export function fetchProject(input: {
  workspaceId: string;
  projectId: string;
}): Promise<{ project: PublicProject }> {
  return apiGet<{ project: PublicProject }>(`/projects/${input.projectId}`, {
    workspaceId: input.workspaceId,
  });
}

export function createProject(input: {
  workspaceId: string;
  projectName: string;
  projectPrompt: string;
  documents: File[];
  onUploadProgress?: (percent: number) => void;
}): Promise<{ project: PublicProject }> {
  const formData = new FormData();
  formData.append("projectName", input.projectName);
  formData.append("projectPrompt", input.projectPrompt);
  for (const file of input.documents) {
    formData.append("documents", file);
  }
  return apiPostForm<{ project: PublicProject }>(
    "/projects",
    formData,
    { workspaceId: input.workspaceId },
    input.onUploadProgress,
  );
}

export function updateProject(input: {
  workspaceId: string;
  projectId: string;
  projectName?: string;
  projectPrompt?: string;
  status?: "active" | "archived";
}): Promise<{ project: PublicProject }> {
  return apiPatch<{ project: PublicProject }>(
    `/projects/${input.projectId}`,
    {
      projectName: input.projectName,
      projectPrompt: input.projectPrompt,
      status: input.status,
    },
    { workspaceId: input.workspaceId },
  );
}

export function deleteProject(input: {
  workspaceId: string;
  projectId: string;
}): Promise<Record<string, never>> {
  return apiDelete<Record<string, never>>(`/projects/${input.projectId}`, {
    workspaceId: input.workspaceId,
  });
}

export function addProjectDocuments(input: {
  workspaceId: string;
  projectId: string;
  documents: File[];
  onUploadProgress?: (percent: number) => void;
}): Promise<{ project: PublicProject }> {
  const formData = new FormData();
  for (const file of input.documents) {
    formData.append("documents", file);
  }
  return apiPostForm<{ project: PublicProject }>(
    `/projects/${input.projectId}/documents`,
    formData,
    { workspaceId: input.workspaceId },
    input.onUploadProgress,
  );
}

export function removeProjectDocument(input: {
  workspaceId: string;
  projectId: string;
  documentId: string;
}): Promise<{ project: PublicProject }> {
  return apiDelete<{ project: PublicProject }>(
    `/projects/${input.projectId}/documents/${input.documentId}`,
    { workspaceId: input.workspaceId },
  );
}

export async function downloadProjectDocument(input: {
  workspaceId: string;
  projectId: string;
  documentId: string;
  originalName: string;
}): Promise<void> {
  const blob = await apiGetBlob(
    `/projects/${input.projectId}/documents/${input.documentId}`,
    { workspaceId: input.workspaceId },
  );
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = input.originalName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);
}
