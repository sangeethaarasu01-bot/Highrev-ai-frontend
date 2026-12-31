"use client";

import { useParams, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { WorkspaceOnboardingGate } from "@/components/workspace/workspace-onboarding-gate";
import { useTestSuite } from "@/hooks/use-test-suites";
import { useWorkspaceContext } from "@/hooks/use-workspace-context";
import { ApiClientError } from "@/lib/api-client";

export default function GenerateTestScenariosPage() {
  const { testSuiteId } = useParams<{ testSuiteId: string }>();
  const router = useRouter();
  const { authLoading, profile, workspaceId } = useWorkspaceContext();
  const suiteQuery = useTestSuite(workspaceId, testSuiteId);

  if (authLoading) {
    return (
      <div className="flex items-center gap-2 text-sm text-zinc-500">
        <Loader2 className="size-4 animate-spin" aria-hidden />
        Loading test suite…
      </div>
    );
  }

  if (!workspaceId || (profile?.workspaces.length ?? 0) === 0) {
    return (
      <div className="mx-auto w-full max-w-lg">
        <WorkspaceOnboardingGate />
      </div>
    );
  }

  const errorMessage =
    suiteQuery.error instanceof ApiClientError
      ? suiteQuery.error.message
      : suiteQuery.isError
        ? "Unable to load test suite"
        : null;

  return (
    <div className="mx-auto w-full max-w-5xl">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-semibold tracking-tight text-zinc-900">
          Generate test scenarios
        </h1>
        <Button
          type="button"
          variant="outline"
          className="h-9 rounded-full px-4"
          onClick={() => router.push("/testing")}
        >
          Close
        </Button>
      </header>

      {suiteQuery.isLoading ? (
        <div className="mt-8 flex items-center gap-2 text-sm text-zinc-500">
          <Loader2 className="size-4 animate-spin" aria-hidden />
          Loading test suite…
        </div>
      ) : null}

      {errorMessage ? (
        <Alert variant="destructive" className="mt-6">
          {errorMessage}
        </Alert>
      ) : null}

      {suiteQuery.data?.testSuite ? (
        <div className="mt-6 space-y-4 rounded-2xl border border-zinc-200 bg-white p-6">
          <div>
            <p className="text-sm font-medium text-zinc-500">Test suite</p>
            <p className="mt-1 text-base font-semibold text-zinc-900">
              {suiteQuery.data.testSuite.name}
            </p>
          </div>
          <div>
            <p className="text-sm font-medium text-zinc-500">
              Prompt for creating test scenarios
            </p>
            <p className="mt-1 whitespace-pre-wrap text-sm text-zinc-700">
              {suiteQuery.data.testSuite.prompt}
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
