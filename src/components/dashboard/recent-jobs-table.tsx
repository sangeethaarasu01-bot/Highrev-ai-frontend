import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { PaginationControls } from "@/components/explorer/pagination-controls";
import { cn } from "cn";
import { formatDateTime, formatNumber, jobTypeLabel } from "@/lib/format";
import type { PublicExtractionJob } from "@/lib/api/types";

type RecentJobsTableProps = {
  jobs: PublicExtractionJob[];
  isLoading?: boolean;
  embedded?: boolean;
  title?: string;
  page?: number;
  totalPages?: number;
  total?: number;
  onPageChange?: (page: number) => void;
  paginationDisabled?: boolean;
};

function statusVariant(status: PublicExtractionJob["status"]) {
  switch (status) {
    case "completed":
      return "success" as const;
    case "failed":
      return "destructive" as const;
    case "processing":
      return "warning" as const;
    default:
      return "muted" as const;
  }
}

export function RecentJobsTable({
  jobs,
  isLoading,
  embedded = false,
  title = "Recent activity",
  page,
  totalPages,
  total,
  onPageChange,
  paginationDisabled,
}: RecentJobsTableProps) {
  const showPagination =
    page != null && totalPages != null && total != null && onPageChange != null;

  return (
    <Card className="h-full rounded-2xl border-border/80 shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-border/60">
        <CardTitle className="text-lg">{title}</CardTitle>
        {!embedded ? (
          <Link
            href="/extraction-history"
            className={cn(
              buttonVariants({ variant: "ghost", size: "sm" }),
              "text-teal-700 hover:text-teal-800",
            )}
          >
            View all
            <ArrowRight />
          </Link>
        ) : null}
      </CardHeader>
      <CardContent className="space-y-3 overflow-x-auto">
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Loading jobs…</p>
        ) : jobs.length === 0 ? (
          <p className="text-sm text-muted-foreground">No extraction jobs yet.</p>
        ) : (
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs text-muted-foreground">
                <th className="py-2 pr-3 font-medium">Type</th>
                <th className="py-2 pr-3 font-medium">Status</th>
                <th className="py-2 pr-3 font-medium">Started</th>
                <th className="py-2 pr-3 font-medium">Completed</th>
                <th className="py-2 pr-3 font-medium">Progress / counts</th>
                <th className="py-2 font-medium">Error</th>
              </tr>
            </thead>
            <tbody>
              {jobs.map((job) => (
                <tr key={job.id} className="border-b border-border/70">
                  <td className="py-3 pr-3">{jobTypeLabel(job.jobType)}</td>
                  <td className="py-3 pr-3">
                    <Badge variant={statusVariant(job.status)}>
                      {job.status}
                      {job.partialFailure && job.status === "completed" ? " · partial" : ""}
                    </Badge>
                  </td>
                  <td className="py-3 pr-3 text-muted-foreground">
                    {formatDateTime(job.startedAt ?? job.createdAt)}
                  </td>
                  <td className="py-3 pr-3 text-muted-foreground">
                    {formatDateTime(job.completedAt ?? job.failedAt)}
                  </td>
                  <td className="py-3 pr-3 text-muted-foreground">
                    {job.status === "pending" || job.status === "processing"
                      ? `${job.progressPercent}%`
                      : summarizeCounts(job)}
                  </td>
                  <td className="py-3 text-destructive">{job.errorMessage ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {showPagination ? (
          <PaginationControls
            page={page}
            totalPages={totalPages}
            total={total}
            onPageChange={onPageChange}
            disabled={isLoading || paginationDisabled}
          />
        ) : null}
      </CardContent>
    </Card>
  );
}

function summarizeCounts(job: PublicExtractionJob): string {
  switch (job.jobType) {
    case "object_metadata":
      return `Objects ${formatNumber(job.objectCount)} · Fields ${formatNumber(job.fieldCount)} · Rules ${formatNumber(job.validationRuleCount)}`;
    case "apex_metadata":
      return `Classes ${formatNumber(job.apexClassCount)} · Triggers ${formatNumber(job.apexTriggerCount)}`;
    case "flow_metadata":
      return `Flows ${formatNumber(job.flowCount)}`;
    case "security_metadata":
      return `Profiles ${formatNumber(job.profileCount)} · Perm sets ${formatNumber(job.permissionSetCount)}`;
    case "lwc_metadata":
      return `Bundles ${formatNumber(job.lwcBundleCount)} · Resources ${formatNumber(job.lwcResourceCount)}`;
    default:
      return "—";
  }
}