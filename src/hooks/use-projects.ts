"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiClientError } from "@/lib/api-client";
import {
  addProjectDocuments,
  createProject,
  deleteProject,
  fetchProject,
  listProjects,
  removeProjectDocument,
  updateProject,
} from "@/lib/api/projects";

export function projectsQueryKey(workspaceId: string) {
  return ["projects", workspaceId] as const;
}

export function projectQueryKey(workspaceId: string, projectId: string) {
  return ["projects", workspaceId, projectId] as const;
}

export function useProjects(workspaceId: string | null) {
  return useQuery({
    queryKey: workspaceId ? projectsQueryKey(workspaceId) : ["projects", "none"],
    queryFn: () => listProjects({ workspaceId: workspaceId! }),
    enabled: Boolean(workspaceId),
  });
}

export function useProject(workspaceId: string | null, projectId: string | null) {
  return useQuery({
    queryKey:
      workspaceId && projectId
        ? projectQueryKey(workspaceId, projectId)
        : ["projects", "none", "detail"],
    queryFn: () => fetchProject({ workspaceId: workspaceId!, projectId: projectId! }),
    enabled: Boolean(workspaceId && projectId),
  });
}

export function useCreateProjectMutation(workspaceId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: {
      projectName: string;
      projectPrompt: string;
      documents: File[];
      onUploadProgress?: (percent: number) => void;
    }) => {
      if (!workspaceId) {
        throw new ApiClientError("No workspace selected");
      }
      return createProject({
        workspaceId,
        projectName: input.projectName,
        projectPrompt: input.projectPrompt,
        documents: input.documents,
        onUploadProgress: input.onUploadProgress,
      });
    },
    onSuccess: async () => {
      if (workspaceId) {
        await queryClient.invalidateQueries({ queryKey: projectsQueryKey(workspaceId) });
      }
    },
  });
}

async function invalidateProjectQueries(
  queryClient: ReturnType<typeof useQueryClient>,
  workspaceId: string,
  projectId?: string,
) {
  await queryClient.invalidateQueries({ queryKey: projectsQueryKey(workspaceId) });
  if (projectId) {
    await queryClient.invalidateQueries({
      queryKey: projectQueryKey(workspaceId, projectId),
    });
  }
}

export function useUpdateProjectMutation(workspaceId: string, projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: { projectName?: string; projectPrompt?: string }) =>
      updateProject({ workspaceId, projectId, ...input }),
    onSuccess: async (data) => {
      queryClient.setQueryData(projectQueryKey(workspaceId, projectId), data);
      await queryClient.invalidateQueries({
        queryKey: projectsQueryKey(workspaceId),
        exact: true,
      });
    },
  });
}

export function useDeleteProjectMutation(workspaceId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (projectId: string) => {
      if (!workspaceId) {
        throw new ApiClientError("No workspace selected");
      }
      return deleteProject({ workspaceId, projectId });
    },
    onSuccess: async (_data, projectId) => {
      if (workspaceId) {
        await invalidateProjectQueries(queryClient, workspaceId, projectId);
      }
    },
  });
}

export function useAddProjectDocumentsMutation(workspaceId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: {
      projectId: string;
      documents: File[];
      onUploadProgress?: (percent: number) => void;
    }) => {
      if (!workspaceId) {
        throw new ApiClientError("No workspace selected");
      }
      return addProjectDocuments({
        workspaceId,
        projectId: input.projectId,
        documents: input.documents,
        onUploadProgress: input.onUploadProgress,
      });
    },
    onSuccess: async (data) => {
      if (workspaceId) {
        await invalidateProjectQueries(queryClient, workspaceId, data.project.id);
      }
    },
  });
}

export function useRemoveProjectDocumentMutation(workspaceId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: { projectId: string; documentId: string }) => {
      if (!workspaceId) {
        throw new ApiClientError("No workspace selected");
      }
      return removeProjectDocument({
        workspaceId,
        projectId: input.projectId,
        documentId: input.documentId,
      });
    },
    onSuccess: async (data) => {
      if (workspaceId) {
        await invalidateProjectQueries(queryClient, workspaceId, data.project.id);
      }
    },
  });
}
