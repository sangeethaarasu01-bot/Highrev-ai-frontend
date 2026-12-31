import { apiGet, apiPostForm } from "@/lib/api/api-response";
import type { PublicTestSuite, TestSuiteLastRunResult } from "@/lib/api/types";

export type ListTestSuitesResult = {
  testSuites: PublicTestSuite[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export function listTestSuites(input: {
  workspaceId: string;
  page?: number;
  limit?: number;
  search?: string;
  lastRunResult?: TestSuiteLastRunResult | "never";
}): Promise<ListTestSuitesResult> {
  return apiGet<ListTestSuitesResult>("/test-suites", {
    workspaceId: input.workspaceId,
    page: input.page ?? 1,
    limit: input.limit ?? 10,
    search: input.search,
    lastRunResult: input.lastRunResult,
  });
}

export function fetchTestSuite(input: {
  workspaceId: string;
  testSuiteId: string;
}): Promise<{ testSuite: PublicTestSuite }> {
  return apiGet<{ testSuite: PublicTestSuite }>(`/test-suites/${input.testSuiteId}`, {
    workspaceId: input.workspaceId,
  });
}

export function createTestSuite(input: {
  workspaceId: string;
  name: string;
  prompt: string;
  documents: File[];
  onUploadProgress?: (percent: number) => void;
}): Promise<{ testSuite: PublicTestSuite }> {
  const formData = new FormData();
  formData.append("name", input.name);
  formData.append("prompt", input.prompt);
  for (const file of input.documents) {
    formData.append("documents", file);
  }
  return apiPostForm<{ testSuite: PublicTestSuite }>(
    "/test-suites",
    formData,
    { workspaceId: input.workspaceId },
    input.onUploadProgress,
  );
}
