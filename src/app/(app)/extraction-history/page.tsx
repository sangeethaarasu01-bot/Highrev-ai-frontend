"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchMetadataJobs } from "@/lib/api/metadata";
import { RecentJobsTable } from "@/components/dashboard/recent-jobs-table";
import { Alert } from "@/components/ui/alert";
import { useWorkspaceContext } from "@/hooks/use-workspace-context";

export default function ExtractionHistoryPage() {
  const { workspaceId, salesforceConnectionId } = useWorkspaceContext();

  const jobsQuery = useQuery({
    queryKey: ["metadata", "jobs", workspaceId, salesforceConnectionId, "history"],
    queryFn: () =>
      fetchMetadataJobs(workspaceId!, {
        salesforceConnectionId: salesforceConnectionId ?? undefined,
        limit: 50,
      }),
    enabled: Boolean(workspaceId),
  });

  if (!workspaceId) {
    return <Alert>No workspace available.</Alert>;
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Extraction History</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Review metadata extraction jobs for the selected Salesforce organization.
        </p>
      </div>
      <RecentJobsTable
        jobs={jobsQuery.data?.jobs ?? []}
        isLoading={jobsQuery.isLoading}
      />
    </div>
  );
}