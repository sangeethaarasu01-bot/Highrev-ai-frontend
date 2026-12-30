"use client";

import { useEffect } from "react";
import {
  useMutation,
  useMutationState,
  useQuery,
  useQueryClient,
  type QueryClient,
  type QueryKey,
} from "@tanstack/react-query";
import { ApiClientError } from "@/lib/api-client";
import {
  createUserStory,
  deleteUserStory,
  generateUserStories,
  getDocumentProcessing,
  getRequirementAnalysis,
  getStoryGeneration,
  getTechnicalDesignGeneration,
  listTechnicalDesigns,
  listUserStories,
  regenerateTechnicalDesign,
  reviewTechnicalDesign,
  reviewUserStory,
  startDocumentProcessing,
  startRequirementAnalysis,
  startTechnicalDesignGeneration,
  updateTechnicalDesign,
  updateUserStory,
  type ProjectScope,
  type TechnicalDesignInput,
  type UserStoryInput,
} from "@/lib/api/project-analysis";

export type ReviewDecision = "approve" | "reject";

type Job = { id: string; status: string; errorMessage?: string };

export function projectKey(scope: ProjectScope, ...parts: string[]) {
  return ["project-analysis", scope.workspaceId, scope.projectId, ...parts] as const;
}

export function isJobRunning(status?: string | null) {
  return status === "pending" || status === "processing";
}

export function errorMessage(error: unknown, fallback = "Something went wrong. Please try again.") {
  return error instanceof ApiClientError ? error.message : fallback;
}

export function useProjectMutation<TInput, TOutput>(
  mutationFn: (input: TInput) => Promise<TOutput>,
  onSuccess: (queryClient: QueryClient, data: TOutput, input: TInput) => unknown,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: async (data, input) => {
      await onSuccess(queryClient, data, input);
    },
  });
}

/** Polls a background job and refreshes its results once it finishes. */
export function useJobQuery<TJob extends Job>(
  queryKey: QueryKey,
  queryFn: () => Promise<{ job: TJob | null }>,
  resultKey?: QueryKey,
  enabled = true,
) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey,
    queryFn,
    enabled,
    refetchInterval: (current) => (isJobRunning(current.state.data?.job?.status) ? 2000 : false),
  });
  const job = query.data?.job;
  const finishedId = job && !isJobRunning(job.status) ? `${job.id}:${job.status}` : null;
  const resultKeyId = resultKey ? JSON.stringify(resultKey) : null;

  useEffect(() => {
    if (finishedId && resultKeyId) {
      void queryClient.invalidateQueries({ queryKey: JSON.parse(resultKeyId) as QueryKey });
    }
  }, [finishedId, queryClient, resultKeyId]);

  return query;
}

export function useDocumentProcessing(scope: ProjectScope) {
  return useQuery({
    queryKey: projectKey(scope, "documents"),
    queryFn: () => getDocumentProcessing(scope),
    refetchInterval: (query) => (isJobRunning(query.state.data?.status) ? 1500 : false),
  });
}

export function useRequirementAnalysis(scope: ProjectScope) {
  return useJobQuery(projectKey(scope, "analysis"), () => getRequirementAnalysis(scope));
}

export function useStartRequirementAnalysis(scope: ProjectScope) {
  return useProjectMutation(
    () => startRequirementAnalysis(scope),
    (queryClient, data) => queryClient.setQueryData(projectKey(scope, "analysis"), data),
  );
}

export function useStoryGeneration(scope: ProjectScope) {
  return useJobQuery(
    projectKey(scope, "story-generation"),
    () => getStoryGeneration(scope),
    projectKey(scope, "stories"),
  );
}

async function waitForJob<TJob extends Job>(
  initial: TJob,
  load: () => Promise<{ job: TJob | null }>,
  onUpdate: (value: { job: TJob }) => void,
) {
  let job = initial;
  onUpdate({ job });
  while (isJobRunning(job.status)) {
    await new Promise((resolve) => setTimeout(resolve, 2000));
    const next = (await load()).job;
    if (!next) {
      throw new ApiClientError("The background job could not be found");
    }
    job = next;
    onUpdate({ job });
  }
  return job;
}

async function runAnalysis(scope: ProjectScope, queryClient: QueryClient) {
  const cache = (name: string) => (data: unknown) =>
    queryClient.setQueryData(projectKey(scope, name), data);

  let processing = await startDocumentProcessing(scope);
  cache("documents")(processing);
  while (isJobRunning(processing.status)) {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    processing = await getDocumentProcessing(scope);
    cache("documents")(processing);
  }

  const analysis = await waitForJob(
    (await startRequirementAnalysis(scope)).job,
    () => getRequirementAnalysis(scope),
    cache("analysis"),
  );
  if (analysis.status !== "completed") {
    throw new ApiClientError(analysis.errorMessage ?? "Requirement analysis failed");
  }
}

/** Processes documents, analyzes requirements, and generates user stories in one run. */
export function useStoryPipeline(scope: ProjectScope) {
  const queryClient = useQueryClient();
  const mutationKey = projectKey(scope, "pipeline");

  const mutation = useMutation({
    mutationKey,
    mutationFn: async ({ force }: { force: boolean }) => {
      const cache = (name: string) => (data: unknown) =>
        queryClient.setQueryData(projectKey(scope, name), data);

      await runAnalysis(scope, queryClient);

      const generation = await waitForJob(
        (await generateUserStories(scope, force)).job,
        () => getStoryGeneration(scope),
        cache("story-generation"),
      );
      if (generation.status !== "completed") {
        throw new ApiClientError(generation.errorMessage ?? "User story generation failed");
      }
      return generation;
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: projectKey(scope, "stories") }),
  });

  // Survives navigating away and back while the run is in progress.
  const running =
    useMutationState({
      filters: { mutationKey, status: "pending" },
      select: (item) => item.mutationId,
    }).length > 0;

  return { start: mutation.mutate, running, error: mutation.error };
}

export function useUserStories(scope: ProjectScope) {
  return useQuery({
    queryKey: projectKey(scope, "stories"),
    queryFn: () => listUserStories(scope),
  });
}

function refreshStories(queryClient: QueryClient, scope: ProjectScope) {
  return queryClient.invalidateQueries({ queryKey: projectKey(scope, "stories") });
}

export function useCreateUserStory(scope: ProjectScope) {
  return useProjectMutation(
    (input: UserStoryInput) => createUserStory(scope, input),
    (queryClient) => refreshStories(queryClient, scope),
  );
}

export function useUpdateUserStory(scope: ProjectScope) {
  return useProjectMutation(
    ({ storyId, input }: { storyId: string; input: UserStoryInput }) =>
      updateUserStory(scope, storyId, input),
    (queryClient) => refreshStories(queryClient, scope),
  );
}

export function useReviewUserStory(scope: ProjectScope) {
  return useProjectMutation(
    ({ storyId, decision }: { storyId: string; decision: ReviewDecision }) =>
      reviewUserStory(scope, storyId, decision),
    (queryClient) => refreshStories(queryClient, scope),
  );
}

export function useDeleteUserStory(scope: ProjectScope) {
  return useProjectMutation(
    (storyId: string) => deleteUserStory(scope, storyId),
    (queryClient) => queryClient.invalidateQueries({ queryKey: projectKey(scope) }),
  );
}

export function useTechnicalDesigns(scope: ProjectScope) {
  return useQuery({
    queryKey: projectKey(scope, "designs"),
    queryFn: () => listTechnicalDesigns(scope),
  });
}

export function useTechnicalDesignJob(scope: ProjectScope, storyId: string) {
  return useJobQuery(
    projectKey(scope, "design-job", storyId),
    () => getTechnicalDesignGeneration(scope, storyId),
    projectKey(scope, "designs"),
  );
}

/** Generates a design, first approving the story and analyzing requirements when needed. */
export function useGenerateTechnicalDesign(scope: ProjectScope, storyId: string) {
  const queryClient = useQueryClient();
  return useProjectMutation(
    async ({
      regenerateDesignId,
      approveStory,
    }: { regenerateDesignId?: string; approveStory?: boolean } = {}) => {
      if (approveStory) {
        await reviewUserStory(scope, storyId, "approve");
        await refreshStories(queryClient, scope);
      }
      // Manually added stories can exist before any requirement analysis has run.
      if ((await getRequirementAnalysis(scope)).job?.status !== "completed") {
        await runAnalysis(scope, queryClient);
      }
      return regenerateDesignId
        ? regenerateTechnicalDesign(scope, regenerateDesignId)
        : startTechnicalDesignGeneration(scope, storyId);
    },
    (queryClient, data) =>
      queryClient.setQueryData(projectKey(scope, "design-job", storyId), data),
  );
}

function refreshDesigns(queryClient: QueryClient, scope: ProjectScope) {
  return queryClient.invalidateQueries({ queryKey: projectKey(scope, "designs") });
}

export function useUpdateTechnicalDesign(scope: ProjectScope) {
  return useProjectMutation(
    ({ designId, input }: { designId: string; input: TechnicalDesignInput }) =>
      updateTechnicalDesign(scope, designId, input),
    (queryClient) => refreshDesigns(queryClient, scope),
  );
}

export function useReviewTechnicalDesign(scope: ProjectScope) {
  return useProjectMutation(
    ({ designId, decision }: { designId: string; decision: ReviewDecision | "reopen" }) =>
      reviewTechnicalDesign(scope, designId, decision),
    (queryClient) => refreshDesigns(queryClient, scope),
  );
}
