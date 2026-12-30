"use client";

import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  isJobRunning,
  projectKey,
  useJobQuery,
  useProjectMutation,
  type ReviewDecision,
} from "@/hooks/use-project-analysis";
import {
  getCodeGeneration,
  getGeneratedArtifact,
  listGeneratedArtifacts,
  reviewGeneratedArtifact,
  startCodeGeneration,
  updateGeneratedArtifact,
} from "@/lib/api/code-generation";
import type { ProjectScope } from "@/lib/api/project-analysis";

export function useCodeGenerationJob(scope: ProjectScope, designId: string | null) {
  const queryClient = useQueryClient();
  const query = useJobQuery(
    projectKey(scope, "code-job", designId ?? "none"),
    () => getCodeGeneration(scope, designId!),
    projectKey(scope, "artifacts"),
    Boolean(designId),
  );
  // Files are saved in batches while the job runs.
  const job = query.data?.job;
  const saved = isJobRunning(job?.status) ? (job?.artifactCount ?? 0) : 0;
  const { workspaceId, projectId } = scope;
  useEffect(() => {
    if (saved > 0) {
      void queryClient.invalidateQueries({ queryKey: projectKey({ workspaceId, projectId }, "artifacts") });
    }
  }, [saved, queryClient, workspaceId, projectId]);
  return query;
}

export function useGeneratedArtifacts(scope: ProjectScope) {
  return useQuery({
    queryKey: projectKey(scope, "artifacts"),
    queryFn: () => listGeneratedArtifacts(scope),
  });
}

export function useGeneratedArtifact(scope: ProjectScope, artifactId: string | null) {
  return useQuery({
    queryKey: projectKey(scope, "artifacts", artifactId ?? "none"),
    queryFn: () => getGeneratedArtifact(scope, artifactId!),
    enabled: Boolean(artifactId),
  });
}

export function useGenerateCode(scope: ProjectScope, designId: string | null) {
  return useProjectMutation(
    (force: boolean) => startCodeGeneration(scope, designId!, force),
    (queryClient, data) =>
      queryClient.setQueryData(projectKey(scope, "code-job", designId ?? "none"), data),
  );
}

export function useUpdateGeneratedArtifact(scope: ProjectScope) {
  return useProjectMutation(
    ({ artifactId, content }: { artifactId: string; content: string }) =>
      updateGeneratedArtifact(scope, artifactId, content),
    (queryClient) =>
      queryClient.invalidateQueries({ queryKey: projectKey(scope, "artifacts") }),
  );
}

export function useReviewGeneratedArtifact(scope: ProjectScope) {
  return useProjectMutation(
    ({ artifactId, decision }: { artifactId: string; decision: ReviewDecision }) =>
      reviewGeneratedArtifact(scope, artifactId, decision),
    (queryClient) =>
      queryClient.invalidateQueries({ queryKey: projectKey(scope, "artifacts") }),
  );
}
