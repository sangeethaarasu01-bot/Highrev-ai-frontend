"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiClientError } from "@/lib/api-client";
import {
  createTestSuite,
  fetchTestSuite,
  listTestSuites,
} from "@/lib/api/test-suites";
import type { TestSuiteLastRunResult } from "@/lib/api/types";

export function testSuitesQueryKey(
  workspaceId: string,
  filters?: {
    search?: string;
    lastRunResult?: TestSuiteLastRunResult | "never" | "all";
    page?: number;
    limit?: number;
  },
) {
  return [
    "test-suites",
    workspaceId,
    filters?.search ?? "",
    filters?.lastRunResult ?? "all",
    filters?.page ?? 1,
    filters?.limit ?? 10,
  ] as const;
}

export function useTestSuites(
  workspaceId: string | null,
  filters?: {
    search?: string;
    lastRunResult?: TestSuiteLastRunResult | "never" | "all";
    page?: number;
    limit?: number;
  },
) {
  const search = filters?.search?.trim() || undefined;
  const lastRunResult =
    filters?.lastRunResult && filters.lastRunResult !== "all"
      ? filters.lastRunResult
      : undefined;
  const page = filters?.page ?? 1;
  const limit = filters?.limit ?? 10;

  return useQuery({
    queryKey: workspaceId
      ? testSuitesQueryKey(workspaceId, {
          search,
          lastRunResult: filters?.lastRunResult ?? "all",
          page,
          limit,
        })
      : ["test-suites", "none"],
    queryFn: () =>
      listTestSuites({
        workspaceId: workspaceId!,
        search,
        lastRunResult,
        page,
        limit,
      }),
    enabled: Boolean(workspaceId),
  });
}

export function useTestSuite(workspaceId: string | null, testSuiteId: string | null) {
  return useQuery({
    queryKey:
      workspaceId && testSuiteId
        ? (["test-suites", workspaceId, testSuiteId] as const)
        : ["test-suites", "none"],
    queryFn: () =>
      fetchTestSuite({
        workspaceId: workspaceId!,
        testSuiteId: testSuiteId!,
      }),
    enabled: Boolean(workspaceId && testSuiteId),
  });
}

export function useCreateTestSuiteMutation(workspaceId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: {
      name: string;
      prompt: string;
      documents: File[];
      onUploadProgress?: (percent: number) => void;
    }) => {
      if (!workspaceId) {
        throw new ApiClientError("No workspace selected");
      }
      return createTestSuite({
        workspaceId,
        name: input.name,
        prompt: input.prompt,
        documents: input.documents,
        onUploadProgress: input.onUploadProgress,
      });
    },
    onSuccess: async () => {
      if (workspaceId) {
        await queryClient.invalidateQueries({ queryKey: ["test-suites", workspaceId] });
      }
    },
  });
}
