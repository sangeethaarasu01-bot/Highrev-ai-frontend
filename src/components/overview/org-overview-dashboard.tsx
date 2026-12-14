"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ExtractionActions } from "@/components/dashboard/extraction-actions";
import { RecentJobsTable } from "@/components/dashboard/recent-jobs-table";
import { SnapshotPanel } from "@/components/dashboard/snapshot-panel";
import { OverviewHeader } from "@/components/overview/overview-header";
import { OverviewMetricsGrid } from "@/components/overview/overview-metrics-grid";
import { OverviewOrgBanner } from "@/components/overview/overview-org-banner";
import { WorkspaceOnboardingGate } from "@/components/workspace/workspace-onboarding-gate";
import { useSyncSnapshotSelection } from "@/hooks/use-object-metadata-snapshot";
import { useWorkspaceContext } from "@/hooks/use-workspace-context";
import { fetchMetadataJobs, fetchMetadataSnapshots } from "@/lib/api/metadata";
import { buildMetadataSummaryCards } from "@/lib/snapshot-summary";
import { Skeleton } from "@/components/ui/skeleton";

export function OrgOverviewDashboard() {
  const {
    authLoading,
    profile,
    workspaceId,
    salesforceConnectionId,
    activeConnection,
    connectionsLoading,
  } = useWorkspaceContext();

  const [selectedSnapshotId, setSelectedSnapshotId] = useState<string | null>(null);

  const snapshotsQuery = useQuery({
    queryKey: [
      "metadata",
      "snapshots",
      workspaceId,
      salesforceConnectionId,
      "overview",
    ],
    queryFn: () =>
      fetchMetadataSnapshots(workspaceId!, {
        salesforceConnectionId: salesforceConnectionId ?? undefined,
        limit: 50,
      }),
    enabled: Boolean(workspaceId),
  });

  const jobsQuery = useQuery({
    queryKey: [
      "metadata",
      "jobs",
      workspaceId,
      salesforceConnectionId,
      "overview",
    ],
    queryFn: () =>
      fetchMetadataJobs(workspaceId!, {
        salesforceConnectionId: salesforceConnectionId ?? undefined,
        limit: 20,
      }),
    enabled: Boolean(workspaceId),
  });

  const snapshots = useMemo(() => {
    const rows = snapshotsQuery.data?.snapshots ?? [];
    return rows.filter(
      (s) => s.status === "completed" || s.status === "failed_partial",
    );
  }, [snapshotsQuery.data?.snapshots]);

  const defaultSnapshotId = snapshots[0]?.id ?? null;
  useSyncSnapshotSelection(
    selectedSnapshotId,
    defaultSnapshotId,
    setSelectedSnapshotId,
  );

  const summaryCards = useMemo(
    () => buildMetadataSummaryCards(snapshotsQuery.data?.snapshots ?? []),
    [snapshotsQuery.data?.snapshots],
  );

  const jobs = jobsQuery.data?.jobs ?? [];
  const activeJobCount = jobs.filter(
    (job) => job.status === "pending" || job.status === "processing",
  ).length;

  if (authLoading) {
    return <OverviewLoadingSkeleton />;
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
      <OverviewHeader
        orgName={activeConnection?.organizationName}
        activeJobCount={activeJobCount}
      />

      <OverviewOrgBanner
        connection={activeConnection}
        isLoading={connectionsLoading}
      />

      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-semibold text-zinc-900">Metadata summary</h2>
          <p className="text-sm text-muted-foreground">
            Latest successful snapshots for objects, Apex, flows, and security.
          </p>
        </div>
        {snapshotsQuery.isLoading ? (
          <Skeleton className="h-48 w-full rounded-2xl" />
        ) : (
          <OverviewMetricsGrid cards={summaryCards} />
        )}
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        <ExtractionActions
          workspaceId={workspaceId}
          salesforceConnectionId={salesforceConnectionId}
          jobs={jobs}
        />
        <SnapshotPanel
          snapshots={snapshots}
          selectedSnapshotId={selectedSnapshotId ?? defaultSnapshotId}
          onSelectSnapshot={setSelectedSnapshotId}
        />
      </div>

      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-semibold text-zinc-900">Recent extraction jobs</h2>
          <p className="text-sm text-muted-foreground">
            Status of the latest metadata runs for this org.
          </p>
        </div>
        <RecentJobsTable jobs={jobs} isLoading={jobsQuery.isLoading} />
      </section>
    </div>
  );
}

function OverviewLoadingSkeleton() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <Skeleton className="h-40 w-full rounded-2xl" />
      <Skeleton className="h-32 w-full rounded-2xl" />
      <Skeleton className="h-64 w-full rounded-2xl" />
    </div>
  );
}