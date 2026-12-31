"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Filter,
  Loader2,
  Plus,
  Search,
} from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { WorkspaceOnboardingGate } from "@/components/workspace/workspace-onboarding-gate";
import { useTestSuites } from "@/hooks/use-test-suites";
import { useWorkspaceContext } from "@/hooks/use-workspace-context";
import { ApiClientError } from "@/lib/api-client";
import type { PublicTestSuite } from "@/lib/api/types";
import {
  TEST_SUITE_FILTER_OPTIONS,
  TEST_SUITE_PAGE_SIZE_OPTIONS,
  formatLastRun,
  formatLastRunResult,
  userInitial,
  type TestSuiteListFilter,
} from "@/lib/test-suites";
import { cn } from "cn";

function TestSuiteRow({ suite }: { suite: PublicTestSuite }) {
  return (
    <tr className="border-t border-zinc-100 bg-white">
      <td className="px-4 py-3.5 align-middle">
        <p className="text-sm font-medium text-zinc-800">{suite.name}</p>
      </td>
      <td className="px-4 py-3.5 align-middle text-sm text-zinc-700">
        {suite.testCaseCount}
      </td>
      <td className="px-4 py-3.5 align-middle text-sm text-zinc-500">
        {formatLastRun(suite.lastRunAt)}
      </td>
      <td className="px-4 py-3.5 align-middle text-sm text-zinc-500">
        {formatLastRunResult(suite.lastRunResultLabel)}
      </td>
      <td className="px-4 py-3.5 align-middle">
        <div className="flex items-center gap-2">
          <span className="flex size-6 items-center justify-center rounded-md bg-teal-600 text-[11px] font-semibold text-white">
            {userInitial(suite.createdBy.fullName)}
          </span>
          <span className="text-sm text-zinc-700">
            {suite.createdBy.fullName}
          </span>
        </div>
      </td>
    </tr>
  );
}

export function TestingListClient() {
  const router = useRouter();
  const { authLoading, workspaceId, profile } = useWorkspaceContext();
  const [search, setSearch] = useState("");
  const [lastRunResult, setLastRunResult] =
    useState<TestSuiteListFilter>("all");
  const [filterOpen, setFilterOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [limit, setLimit] =
    useState<(typeof TEST_SUITE_PAGE_SIZE_OPTIONS)[number]>(10);

  const suitesQuery = useTestSuites(workspaceId, {
    search,
    lastRunResult,
    page,
    limit,
  });

  const suites = suitesQuery.data?.testSuites ?? [];
  const pagination = suitesQuery.data?.pagination;
  const total = pagination?.total ?? 0;
  const totalPages = Math.max(pagination?.totalPages ?? 0, 1);
  const hasFilters = useMemo(
    () => Boolean(search.trim()) || lastRunResult !== "all",
    [search, lastRunResult],
  );
  const rangeStart = total === 0 ? 0 : (page - 1) * limit + 1;
  const rangeEnd = Math.min(page * limit, total);

  useEffect(() => {
    setPage(1);
  }, [search, lastRunResult, limit]);

  useEffect(() => {
    if (
      pagination &&
      pagination.totalPages > 0 &&
      page > pagination.totalPages
    ) {
      setPage(pagination.totalPages);
    }
  }, [page, pagination]);

  if (authLoading) {
    return (
      <div className="flex items-center gap-2 text-sm text-zinc-500">
        <Loader2 className="size-4 animate-spin" aria-hidden />
        Loading test suites…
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
    suitesQuery.error instanceof ApiClientError
      ? suitesQuery.error.message
      : suitesQuery.isError
        ? "Unable to load test suites"
        : null;

  return (
    <div className="mx-auto flex w-full max-w-1xl flex-col">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
          Testing
        </h1>
        <Button
          type="button"
          className="h-9 rounded-lg bg-teal-600 px-3 text-white hover:bg-teal-700"
          onClick={() => router.push("/testing/new")}
        >
          <Plus className="size-4" />
          Create Test Suite
        </Button>
      </div>

      <div className="mt-5 flex items-center gap-2">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-400" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search test suite..."
            aria-label="Search test suite"
            className="h-10 rounded-lg border-zinc-200 bg-white pl-9"
          />
        </div>
        <div className="relative">
          <button
            type="button"
            className={cn(
              "flex size-10 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-500 hover:bg-zinc-50",
              lastRunResult !== "all" && "border-teal-300 text-teal-700",
            )}
            aria-label="Filter test suites"
            aria-expanded={filterOpen}
            onClick={() => setFilterOpen((open) => !open)}
          >
            <Filter className="size-4" />
          </button>
          {filterOpen ? (
            <>
              <button
                type="button"
                className="fixed inset-0 z-10 cursor-default"
                aria-label="Close test suite filters"
                onClick={() => setFilterOpen(false)}
              />
              <div className="absolute left-0 z-20 mt-1 w-48 rounded-lg border border-zinc-200 bg-white p-1 shadow-lg">
                {TEST_SUITE_FILTER_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    className={cn(
                      "flex w-full rounded-md px-2 py-1.5 text-left text-sm hover:bg-zinc-50",
                      lastRunResult === option.value
                        ? "bg-teal-50 text-teal-800"
                        : "text-zinc-700",
                    )}
                    onClick={() => {
                      setLastRunResult(option.value);
                      setFilterOpen(false);
                    }}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </>
          ) : null}
        </div>
      </div>

      {errorMessage ? (
        <Alert variant="destructive" className="mt-6">
          {errorMessage}
        </Alert>
      ) : null}

      {suitesQuery.isLoading ? (
        <div className="mt-8 flex items-center gap-2 text-sm text-zinc-500">
          <Loader2 className="size-4 animate-spin" aria-hidden />
          Loading test suites…
        </div>
      ) : null}

      {!suitesQuery.isLoading && !errorMessage && suites.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-zinc-300 bg-zinc-50 px-6 py-16 text-center">
          <h2 className="text-lg font-semibold text-zinc-900">
            {hasFilters ? "No matching test suites" : "No test suites yet"}
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            {hasFilters
              ? "Try a different search or last run filter."
              : "Create a test suite to start adding test cases."}
          </p>
          {!hasFilters ? (
            <Button
              type="button"
              className="mt-6 h-9 rounded-lg bg-teal-600 px-3 text-white hover:bg-teal-700"
              onClick={() => router.push("/testing/new")}
            >
              <Plus className="size-4" />
              Create Test Suite
            </Button>
          ) : null}
        </div>
      ) : null}

      {suites.length > 0 ? (
        <div className="mt-5 overflow-hidden rounded-xl border border-zinc-200">
          <div className="overflow-x-auto">
            <table className="min-w-full border-collapse">
              <thead className="bg-zinc-50">
                <tr className="text-left text-xs font-medium text-zinc-500">
                  <th className="px-4 py-3 font-medium">Test suite</th>
                  <th className="px-4 py-3 font-medium">Test Cases</th>
                  <th className="px-4 py-3 font-medium">Last Run</th>
                  <th className="px-4 py-3 font-medium">Result of last run</th>
                  <th className="px-4 py-3 font-medium">Created by</th>
                </tr>
              </thead>
              <tbody>
                {suites.map((suite) => (
                  <TestSuiteRow key={suite.id} suite={suite} />
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-col gap-3 border-t border-zinc-100 px-4 py-3 text-sm text-zinc-500 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2">
                <span>Items per page</span>
                <select
                  aria-label="Items per page"
                  className="h-8 rounded-md border border-zinc-200 bg-white px-2 text-sm text-zinc-700"
                  value={limit}
                  onChange={(event) =>
                    setLimit(
                      Number(
                        event.target.value,
                      ) as (typeof TEST_SUITE_PAGE_SIZE_OPTIONS)[number],
                    )
                  }
                >
                  {TEST_SUITE_PAGE_SIZE_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>
              <span>
                {rangeStart}-{rangeEnd} of {total} items
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 disabled:opacity-40"
                aria-label="Previous page"
                disabled={page <= 1 || suitesQuery.isFetching}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                <ChevronLeft className="size-4" />
              </button>
              <span>
                {page} of {totalPages} pages
              </span>
              <button
                type="button"
                className="rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 disabled:opacity-40"
                aria-label="Next page"
                disabled={page >= totalPages || suitesQuery.isFetching}
                onClick={() => setPage((current) => current + 1)}
              >
                <ChevronRight className="size-4" />
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
