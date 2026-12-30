"use client";

import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ExtractionActions } from "@/components/dashboard/extraction-actions";
import { RecentJobsTable } from "@/components/dashboard/recent-jobs-table";
import { SnapshotPanel } from "@/components/dashboard/snapshot-panel";
import { OverviewMetricsGrid } from "@/components/overview/overview-metrics-grid";
import { OverviewOrgBanner } from "@/components/overview/overview-org-banner";
import { Alert } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { useWorkspaceContext } from "@/hooks/use-workspace-context";
import { fetchMetadataJobs, fetchMetadataSnapshots } from "@/lib/api/metadata";
import { buildMetadataSummaryCards } from "@/lib/snapshot-summary";
import { WorkspaceOnboardingGate } from "@/components/workspace/workspace-onboarding-gate";

const HISTORY_PAGE_SIZE = 10;

export function MetadataExtractionDashboard() {
  const {
    authLoading,
    profile,
    workspaceId,
    salesforceConnectionId,
    activeConnection,
    connectionsLoading,
  } = useWorkspaceContext();
  const [historyPage, setHistoryPage] = useState(1);

  useEffect(() => {
    setHistoryPage(1);
  }, [workspaceId, salesforceConnectionId]);

  const snapshotsQuery = useQuery({
    queryKey: [
      "metadata",
      "snapshots",
      workspaceId,
      salesforceConnectionId,
      "dashboard",
    ],
    queryFn: () =>
      fetchMetadataSnapshots(workspaceId!, {
        salesforceConnectionId: salesforceConnectionId ?? undefined,
        limit: 50,
      }),
    enabled: Boolean(workspaceId),
  });

  const jobsQuery = useQuery({
    queryKey: ["metadata", "jobs", workspaceId, salesforceConnectionId, "dashboard"],
    queryFn: () =>
      fetchMetadataJobs(workspaceId!, {
        salesforceConnectionId: salesforceConnectionId ?? undefined,
        limit: 50,
      }),
    enabled: Boolean(workspaceId),
    refetchInterval: (query) => {
      const jobs = query.state.data?.jobs ?? [];
      const active = jobs.some(
        (job) => job.status === "pending" || job.status === "processing",
      );
      return active ? 4000 : false;
    },
  });

  const historyQuery = useQuery({
    queryKey: [
      "metadata",
      "jobs",
      workspaceId,
      salesforceConnectionId,
      "history",
      historyPage,
    ],
    queryFn: () =>
      fetchMetadataJobs(workspaceId!, {
        salesforceConnectionId: salesforceConnectionId ?? undefined,
        page: historyPage,
        limit: HISTORY_PAGE_SIZE,
      }),
    enabled: Boolean(workspaceId),
    placeholderData: (previousData, previousQuery) => {
      const previousKey = previousQuery?.queryKey;
      const sameScope =
        previousKey?.[2] === workspaceId &&
        previousKey?.[3] === salesforceConnectionId &&
        previousKey?.[4] === "history";
      return sameScope ? previousData : undefined;
    },
    refetchInterval: (query) => {
      const jobs = query.state.data?.jobs ?? [];
      const active = jobs.some(
        (job) => job.status === "pending" || job.status === "processing",
      );
      return active ? 4000 : false;
    },
  });

  const historyPagination = historyQuery.data?.pagination;
  useEffect(() => {
    const totalPages = historyPagination?.totalPages ?? 0;
    if (totalPages > 0 && historyPage > totalPages) {
      setHistoryPage(totalPages);
    }
  }, [historyPage, historyPagination?.totalPages]);

  const snapshots = useMemo(() => {
    return (snapshotsQuery.data?.snapshots ?? []).filter(
      (snapshot) =>
        snapshot.status === "completed" || snapshot.status === "failed_partial",
    );
  }, [snapshotsQuery.data?.snapshots]);

  const summaryCards = useMemo(
    () => buildMetadataSummaryCards(snapshotsQuery.data?.snapshots ?? []),
    [snapshotsQuery.data?.snapshots],
  );

  const jobs = jobsQuery.data?.jobs ?? [];
  const activeJobCount = jobs.filter(
    (job) => job.status === "pending" || job.status === "processing",
  ).length;

  if (authLoading) {
    return (
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-48 w-full rounded-2xl" />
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

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
          Metadata extraction
        </h1>
        <p className="text-sm text-muted-foreground">
          Extract Salesforce metadata for Organization Explorer, dependency mapping, and AI
          analysis. Select an org in the header, then start extraction by category or run all.
        </p>
      </header>

      {!salesforceConnectionId ? (
        <Alert>
          Connect a Salesforce organization from Workspace Settings → Connections to begin
          metadata extraction.
        </Alert>
      ) : null}

      <OverviewOrgBanner connection={activeConnection} isLoading={connectionsLoading} />

      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-semibold text-zinc-900">Extracted components</h2>
          <p className="text-sm text-muted-foreground">
            Each metric uses the latest snapshot for its extraction type (object, Apex, flow, security,
            or LWC)—not a single combined org snapshot. Open Organization Explorer to browse by
            category.
            {activeJobCount > 0
              ? ` ${activeJobCount} job${activeJobCount === 1 ? "" : "s"} running…`
              : ""}
          </p>
        </div>
        {snapshotsQuery.isLoading ? (
          <Skeleton className="h-40 w-full rounded-2xl" />
        ) : (
          <OverviewMetricsGrid cards={summaryCards} />
        )}
      </section>

      {workspaceId && salesforceConnectionId ? (
        <ExtractionActions
          workspaceId={workspaceId}
          salesforceConnectionId={salesforceConnectionId}
          jobs={jobs}
        />
      ) : null}

      <div className="grid gap-6 xl:grid-cols-2">
        <SnapshotPanel
          snapshots={snapshots}
          selectedSnapshotId={snapshots[0]?.id ?? null}
          onSelectSnapshot={() => undefined}
        />
        <RecentJobsTable
          jobs={jobs.slice(0, 8)}
          isLoading={jobsQuery.isLoading}
          embedded
          title="Recent activity"
        />
      </div>

      <RecentJobsTable
        jobs={historyQuery.data?.jobs ?? []}
        isLoading={historyQuery.isLoading}
        embedded
        title="Extraction history"
        page={historyPage}
        totalPages={historyPagination?.totalPages ?? 1}
        total={historyPagination?.total ?? 0}
        onPageChange={setHistoryPage}
        paginationDisabled={historyQuery.isPlaceholderData}
      />
    </div>
  );
}