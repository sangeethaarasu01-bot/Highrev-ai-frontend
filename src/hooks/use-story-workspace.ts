"use client";

import { useEffect, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { projectKey, useProjectMutation } from "@/hooks/use-project-analysis";
import * as api from "@/lib/api/story-workspace";
import type { DataRecordSet, StoryRef, StoryWorkspace, WorkspaceSection } from "@/lib/api/story-workspace";

const workspaceKey = ({ scope, storyId }: StoryRef) => projectKey(scope, "workspace", storyId);

export function useStoryWorkspace(ref: StoryRef) {
  const queryClient = useQueryClient();
  const { workspaceId, projectId } = ref.scope;
  const query = useQuery({
    queryKey: workspaceKey(ref),
    queryFn: () => api.getStoryWorkspace(ref),
    refetchInterval: (current) =>
      Object.values(current.state.data?.workspace.tasks ?? {}).some(
        (task) => task?.status === "processing",
      )
        ? 1500
        : false,
  });

  // Chat edits to the design or code live in other queries.
  const workspace = query.data?.workspace;
  const lastApplied = (section: WorkspaceSection) =>
    workspace?.chats[section].findLast((message) => message.applied)?.id ?? "";
  const designEdit = lastApplied("design");
  const codeTask = workspace?.tasks.code;
  const codeEdit = `${lastApplied("code")}:${codeTask?.kind === "generate" && codeTask.status === "completed" ? codeTask.id : ""}`;
  const loaded = Boolean(workspace);
  const seen = useRef<{ designEdit: string; codeEdit: string } | null>(null);

  useEffect(() => {
    if (!loaded) return;
    const previous = seen.current;
    seen.current = { designEdit, codeEdit };
    if (!previous) return;
    const refresh = (name: string) =>
      void queryClient.invalidateQueries({ queryKey: projectKey({ workspaceId, projectId }, name) });
    if (designEdit && designEdit !== previous.designEdit) refresh("designs");
    if (codeEdit && codeEdit !== previous.codeEdit) refresh("artifacts");
  }, [loaded, designEdit, codeEdit, queryClient, workspaceId, projectId]);

  return query;
}

export function useRefreshWorkspace(ref: StoryRef) {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: workspaceKey(ref) });
}

function useWorkspaceMutation<T>(
  ref: StoryRef,
  run: (input: T) => Promise<{ workspace: StoryWorkspace }>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: async (data) => {
      await queryClient.cancelQueries({ queryKey: workspaceKey(ref) });
      queryClient.setQueryData(workspaceKey(ref), data);
    },
  });
}

export const useGenerateRecords = (ref: StoryRef) =>
  useWorkspaceMutation(ref, () => api.generateRecords(ref));
export const useSaveRecords = (ref: StoryRef) =>
  useWorkspaceMutation(ref, (records: DataRecordSet[]) => api.saveRecords(ref, records));
export const useGenerateCodeDocument = (ref: StoryRef) =>
  useWorkspaceMutation(ref, () => api.generateCodeDocument(ref));
export const useGenerateTests = (ref: StoryRef) =>
  useWorkspaceMutation(ref, () => api.generateTests(ref));
export const useRunTests = (ref: StoryRef) =>
  useWorkspaceMutation(ref, (scenarioIds: string[]) => api.runTests(ref, scenarioIds));
export const useDeleteTest = (ref: StoryRef) =>
  useWorkspaceMutation(ref, (scenarioId: string) => api.deleteTest(ref, scenarioId));
export const useSendChatMessage = (ref: StoryRef) =>
  useWorkspaceMutation(ref, (input: Parameters<typeof api.sendChatMessage>[1]) =>
    api.sendChatMessage(ref, input),
  );
export const useClearChat = (ref: StoryRef) =>
  useWorkspaceMutation(ref, (section: WorkspaceSection) => api.clearChat(ref, section));

export function useSetStoryCompleted(ref: StoryRef) {
  return useProjectMutation(
    (completed: boolean) => api.setStoryCompleted(ref, completed),
    (queryClient) => queryClient.invalidateQueries({ queryKey: projectKey(ref.scope, "stories") }),
  );
}
