"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { projectKey } from "@/hooks/use-project-analysis";
import * as api from "@/lib/api/deployment";
import type { StoryRef } from "@/lib/api/story-workspace";

// Kept under "artifacts" so every file change refreshes the manifest.
const deploymentKey = ({ scope, storyId }: StoryRef) =>
  projectKey(scope, "artifacts", "deployment", storyId);

export function useDeployment(ref: StoryRef, enabled: boolean) {
  return useQuery({
    queryKey: deploymentKey(ref),
    queryFn: () => api.getDeployment(ref),
    enabled,
    refetchInterval: (query) =>
      query.state.data?.deployment.latest?.status === "running" ? 1500 : false,
  });
}

function useDeploymentMutation<T>(
  ref: StoryRef,
  run: (input: T) => Promise<{ deployment: api.Deployment }>,
  refreshFiles = false,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: async (data) => {
      await queryClient.cancelQueries({ queryKey: deploymentKey(ref) });
      queryClient.setQueryData(deploymentKey(ref), data);
      if (refreshFiles) {
        await queryClient.invalidateQueries({ queryKey: projectKey(ref.scope, "artifacts") });
      }
    },
    // A conflict usually means the files or the org changed elsewhere.
    onError: () => void queryClient.invalidateQueries({ queryKey: projectKey(ref.scope, "artifacts") }),
  });
}

export const useStartDeployment = (ref: StoryRef) =>
  useDeploymentMutation(ref, (input: Parameters<typeof api.startDeployment>[1]) =>
    api.startDeployment(ref, input),
  );

export const useSetFileIncluded = (ref: StoryRef) =>
  useDeploymentMutation(
    ref,
    ({ artifactId, included }: { artifactId: string; included: boolean }) =>
      api.setFileIncluded(ref, artifactId, included),
    true,
  );
