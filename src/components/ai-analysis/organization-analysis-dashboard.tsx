"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Play, Search, Sparkles } from "lucide-react";
import { ApiClientError } from "@/lib/api-client";
import {
  getOrganizationAnalysisJob,
  listOrganizationAnalysisFindings,
  listOrganizationAnalysisJobs,
  startOrganizationAnalysis,
} from "@/lib/api/organization-analysis";
import type {
  AnalysisCategory,
  AnalysisSeverity,
  PublicOrganizationAnalysisFinding,
  PublicOrganizationAnalysisJob,
} from "@/lib/api/types";
import { useWorkspaceContext } from "@/hooks/use-workspace-context";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { PaginationControls } from "@/components/explorer/pagination-controls";
import { cn } from "cn";

const SEVERITIES: AnalysisSeverity[] = [
  "Critical",
  "High",
  "Medium",
  "Low",
  "Informational",
];

const CATEGORIES: AnalysisCategory[] = [
  "Organization Overview",
  "Metadata Analysis",
  "Object and Field Analysis",
  "Apex Code Analysis",
  "LWC Analysis",
  "Flow Analysis",
  "Security Analysis",
  "Dependency Analysis",
  "Architecture Analysis",
  "Technical Debt Analysis",
  "Risk Identification",
  "Optimization Recommendations",
];

function severityVariant(severity: AnalysisSeverity) {
  switch (severity) {
    case "Critical":
      return "destructive" as const;
    case "High":
      return "warning" as const;
    case "Medium":
      return "warning" as const;
    case "Low":
      return "muted" as const;
    default:
      return "secondary" as const;
  }
}

function statusLabel(job: PublicOrganizationAnalysisJob) {
  if (job.status === "processing" || job.status === "pending") {
    return "Running";
  }
  if (job.status === "failed") {
    return "Failed";
  }
  return job.analysisStatus === "incomplete" ? "Completed (incomplete)" : "Completed";
}

export function OrganizationAnalysisDashboard() {
  const queryClient = useQueryClient();
  const {
    workspaceId,
    salesforceConnectionId,
    activeConnection,
    activeWorkspace,
  } = useWorkspaceContext();

  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [severityFilter, setSeverityFilter] = useState<AnalysisSeverity | "">("");
  const [categoryFilter, setCategoryFilter] = useState<AnalysisCategory | "">("");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selectedFindingId, setSelectedFindingId] = useState<string | null>(null);
  const [view, setView] = useState<"dashboard" | "recommendations" | "history">("dashboard");

  useEffect(() => {
    const handle = window.setTimeout(() => setDebouncedSearch(search), 300);
    return () => window.clearTimeout(handle);
  }, [search]);

  const jobsQuery = useQuery({
    queryKey: [
      "organization-analysis-jobs",
      workspaceId,
      salesforceConnectionId,
    ],
    enabled: Boolean(workspaceId && salesforceConnectionId),
    queryFn: () =>
      listOrganizationAnalysisJobs({
        workspaceId: workspaceId!,
        salesforceConnectionId: salesforceConnectionId ?? undefined,
        page: 1,
        limit: 20,
      }),
  });

  const latestJobId = jobsQuery.data?.jobs[0]?.id ?? null;
  const activeJobId = selectedJobId ?? latestJobId;

  const activeJobQuery = useQuery({
    queryKey: ["organization-analysis-job", workspaceId, activeJobId],
    enabled: Boolean(workspaceId && activeJobId),
    queryFn: () =>
      getOrganizationAnalysisJob({
        workspaceId: workspaceId!,
        jobId: activeJobId!,
      }),
    refetchInterval: (query) => {
      const status = query.state.data?.job.status;
      return status === "pending" || status === "processing" ? 3000 : false;
    },
  });

  const findingsQuery = useQuery({
    queryKey: [
      "organization-analysis-findings",
      workspaceId,
      activeJobId,
      severityFilter,
      categoryFilter,
      debouncedSearch,
      page,
    ],
    enabled:
      Boolean(workspaceId && activeJobId) &&
      activeJobQuery.data?.job.status === "completed",
    queryFn: () =>
      listOrganizationAnalysisFindings({
        workspaceId: workspaceId!,
        jobId: activeJobId!,
        severity: severityFilter || undefined,
        category: categoryFilter || undefined,
        search: debouncedSearch || undefined,
        page,
        limit: 25,
      }),
  });

  const startMutation = useMutation({
    mutationFn: () =>
      startOrganizationAnalysis({
        workspaceId: workspaceId!,
        salesforceConnectionId: salesforceConnectionId!,
      }),
    onSuccess: (data) => {
      setSelectedJobId(data.job.id);
      setSelectedFindingId(null);
      void queryClient.invalidateQueries({ queryKey: ["organization-analysis-jobs"] });
    },
  });

  const activeJob = activeJobQuery.data?.job;
  const findings = useMemo(
    () => findingsQuery.data?.findings ?? [],
    [findingsQuery.data?.findings],
  );
  const selectedFinding: PublicOrganizationAnalysisFinding | undefined =
    findings.find((item) => item.id === selectedFindingId) ?? findings[0];

  const recommendations = useMemo(
    () => findings.filter((item) => item.recommendation.trim().length > 0),
    [findings],
  );

  const missingConnection = !workspaceId || !salesforceConnectionId || !activeConnection;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <Section className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Sparkles className="size-5 text-teal-600" />
            <h1 className="text-2xl font-semibold text-zinc-900">
              AI Organization Analysis
            </h1>
          </div>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Analyze extracted Salesforce metadata for risks, architecture insights, and
            optimization recommendations. Analysis uses stored snapshots only — it does not
            re-run metadata extraction.
          </p>
          {activeWorkspace && activeConnection ? (
            <p className="text-xs text-zinc-500">
              {activeWorkspace.workspaceName} · {activeConnection.organizationName}
            </p>
          ) : null}
        </div>
        <Button
          onClick={() => startMutation.mutate()}
          disabled={missingConnection || startMutation.isPending}
        >
          {startMutation.isPending ? (
            <Loader2 className="mr-2 size-4 animate-spin" />
          ) : (
            <Play className="mr-2 size-4" />
          )}
          Start Analysis
        </Button>
      </Section>

      {missingConnection ? (
        <Alert variant="warning">
          Connect a Salesforce org and select it in the header before starting analysis.
        </Alert>
      ) : null}

      {startMutation.error instanceof ApiClientError ? (
        <Alert variant="destructive">{startMutation.error.message}</Alert>
      ) : null}

      <Section className="flex flex-wrap gap-2">
        {(
          [
            ["dashboard", "Dashboard"],
            ["recommendations", "Recommendations"],
            ["history", "Analysis History"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setView(id)}
            className={cn(
              "rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
              view === id
                ? "bg-teal-100 text-teal-900"
                : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200",
            )}
          >
            {label}
          </button>
        ))}
      </Section>

      {view === "history" ? (
        <Card>
          <CardHeader>
            <CardTitle>Analysis history</CardTitle>
            <CardDescription>Previous analysis runs for this Salesforce connection.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {jobsQuery.isLoading ? <Skeleton className="h-24 w-full" /> : null}
            {!jobsQuery.isLoading && (jobsQuery.data?.jobs.length ?? 0) === 0 ? (
              <p className="text-sm text-muted-foreground">No analysis runs yet.</p>
            ) : null}
            {jobsQuery.data?.jobs.map((job) => (
              <button
                key={job.id}
                type="button"
                onClick={() => {
                  setSelectedJobId(job.id);
                  setView("dashboard");
                }}
                className={cn(
                  "flex w-full flex-col gap-1 rounded-lg border p-3 text-left transition-colors hover:bg-zinc-50",
                  activeJobId === job.id && "border-teal-300 bg-teal-50/40",
                )}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium">{statusLabel(job)}</span>
                  <Badge variant="muted">{job.findingCount} findings</Badge>
                  {job.analysisStatus === "incomplete" ? (
                    <Badge variant="warning">Incomplete metadata</Badge>
                  ) : null}
                </div>
                <span className="text-xs text-zinc-500">
                  {new Date(job.createdAt).toLocaleString()}
                </span>
                {job.errorMessage ? (
                  <span className="text-xs text-red-600">{job.errorMessage}</span>
                ) : null}
              </button>
            ))}
          </CardContent>
        </Card>
      ) : null}

      {view !== "history" ? (
        <>
          {activeJobQuery.isLoading && !activeJob ? (
            <Skeleton className="h-40 w-full" />
          ) : null}

          {activeJob?.status === "failed" ? (
            <Alert variant="destructive">
              {activeJob.errorMessage ?? "Organization analysis failed."}
            </Alert>
          ) : null}

          {activeJob &&
          (activeJob.status === "pending" || activeJob.status === "processing") ? (
            <Alert>
              <div className="flex items-center gap-2 text-sm">
                <Loader2 className="size-4 animate-spin" />
                Analysis is running using the latest extracted metadata snapshots…
              </div>
            </Alert>
          ) : null}

          {activeJob?.status === "completed" && view === "dashboard" ? (
            <Section className="grid gap-4 lg:grid-cols-3">
              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle>Executive summary</CardTitle>
                  <CardDescription>
                    Status: {statusLabel(activeJob)}
                    {activeJob.completenessNotes ? ` — ${activeJob.completenessNotes}` : ""}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 text-sm text-zinc-700">
                  <p>{activeJob.executiveSummary}</p>
                  <div>
                    <p className="mb-1 font-medium text-zinc-900">Risk summary</p>
                    <p>{activeJob.riskSummary}</p>
                  </div>
                  <SnapshotCoverage refs={activeJob.metadataSnapshotRefs} />
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Severity breakdown</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {SEVERITIES.map((severity) => (
                    <div
                      key={severity}
                      className="flex items-center justify-between text-sm"
                    >
                      <Badge variant={severityVariant(severity)}>{severity}</Badge>
                      <span>{activeJob.severityCounts[severity] ?? 0}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </Section>
          ) : null}

          {activeJob?.status === "completed" && view === "recommendations" ? (
            <Card>
              <CardHeader>
                <CardTitle>Recommendations</CardTitle>
                <CardDescription>
                  Prioritized remediation guidance from the latest completed analysis.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {recommendations.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No recommendations available.</p>
                ) : (
                  recommendations.map((item) => (
                    <div key={item.id} className="rounded-lg border p-4">
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <Badge variant={severityVariant(item.severity)}>
                          {item.severity}
                        </Badge>
                        <span className="text-sm font-medium">{item.title}</span>
                      </div>
                      <p className="text-sm text-zinc-700">{item.recommendation}</p>
                      <p className="mt-2 text-xs text-zinc-500">{item.suggestedRemediation}</p>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          ) : null}

          {activeJob?.status === "completed" && view === "dashboard" ? (
            <Section className="grid gap-4 lg:grid-cols-5">
              <Card className="lg:col-span-3">
                <CardHeader className="space-y-3">
                  <CardTitle>Findings</CardTitle>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <div className="relative flex-1">
                      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-400" />
                      <Input
                        className="pl-9"
                        placeholder="Search findings"
                        value={search}
                        onChange={(event) => {
                          setSearch(event.target.value);
                          setPage(1);
                        }}
                      />
                    </div>
                    <select
                      className="h-9 rounded-md border border-zinc-200 bg-white px-2 text-sm"
                      value={severityFilter}
                      onChange={(event) => {
                        setSeverityFilter(event.target.value as AnalysisSeverity | "");
                        setPage(1);
                      }}
                    >
                      <option value="">All severities</option>
                      {SEVERITIES.map((severity) => (
                        <option key={severity} value={severity}>
                          {severity}
                        </option>
                      ))}
                    </select>
                    <select
                      className="h-9 rounded-md border border-zinc-200 bg-white px-2 text-sm"
                      value={categoryFilter}
                      onChange={(event) => {
                        setCategoryFilter(event.target.value as AnalysisCategory | "");
                        setPage(1);
                      }}
                    >
                      <option value="">All categories</option>
                      {CATEGORIES.map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2">
                  {findingsQuery.isLoading ? <Skeleton className="h-32 w-full" /> : null}
                  {!findingsQuery.isLoading && findings.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      No findings match the current filters.
                    </p>
                  ) : null}
                  {findings.map((finding) => (
                    <button
                      key={finding.id}
                      type="button"
                      onClick={() => setSelectedFindingId(finding.id)}
                      className={cn(
                        "flex w-full flex-col gap-1 rounded-lg border p-3 text-left hover:bg-zinc-50",
                        selectedFinding?.id === finding.id && "border-teal-300 bg-teal-50/30",
                      )}
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={severityVariant(finding.severity)}>
                          {finding.severity}
                        </Badge>
                        <span className="text-sm font-medium">{finding.title}</span>
                      </div>
                      <span className="text-xs text-zinc-500">{finding.category}</span>
                      <span className="line-clamp-2 text-sm text-zinc-700">
                        {finding.description}
                      </span>
                    </button>
                  ))}
                  {findingsQuery.data ? (
                    <PaginationControls
                      page={findingsQuery.data.pagination.page}
                      totalPages={findingsQuery.data.pagination.totalPages}
                      total={findingsQuery.data.pagination.total}
                      onPageChange={setPage}
                    />
                  ) : null}
                </CardContent>
              </Card>
              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle>Finding detail</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  {!selectedFinding ? (
                    <p className="text-muted-foreground">Select a finding to inspect evidence.</p>
                  ) : (
                    <>
                      <Detail label="Component" value={selectedFinding.affectedComponent} />
                      <Detail label="API name" value={selectedFinding.componentApiName} />
                      <Detail label="Evidence" value={selectedFinding.evidence} />
                      <Detail
                        label="Technical explanation"
                        value={selectedFinding.technicalExplanation}
                      />
                      <Detail label="Impact" value={selectedFinding.impact} />
                      <Detail label="Remediation" value={selectedFinding.suggestedRemediation} />
                    </>
                  )}
                </CardContent>
              </Card>
            </Section>
          ) : null}
        </>
      ) : null}
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">{label}</p>
      <p className="mt-1 whitespace-pre-wrap text-zinc-800">{value}</p>
    </div>
  );
}

function SnapshotCoverage({
  refs,
}: {
  refs: PublicOrganizationAnalysisJob["metadataSnapshotRefs"];
}) {
  if (refs.length === 0) {
    return (
      <p className="text-sm text-amber-800">
        No snapshot references were recorded for this analysis run.
      </p>
    );
  }
  return (
    <div>
      <p className="mb-2 font-medium text-zinc-900">Metadata snapshots used</p>
      <ul className="space-y-1 text-xs text-zinc-600">
        {refs.map((item) => (
          <li key={`${item.snapshotKind}-${item.snapshotId}`}>
            {item.snapshotKind} · v{item.version} · {item.status}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Section({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return <section className={className}>{children}</section>;
}