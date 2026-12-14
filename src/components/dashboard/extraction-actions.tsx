"use client";

import { Loader2, RefreshCw } from "lucide-react";
import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ApiClientError } from "@/lib/api-client";
import {
  startApexMetadataExtract,
  startFlowMetadataExtract,
  startLwcMetadataExtract,
  startObjectMetadataExtract,
  startSecurityMetadataExtract,
} from "@/lib/api/metadata";
import type { MetadataExtractionJobType, PublicExtractionJob } from "@/lib/api/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";

type ExtractionActionsProps = {
  workspaceId: string;
  salesforceConnectionId: string | null;
  jobs: PublicExtractionJob[];
};

type ActionConfig = {
  title: string;
  description: string;
  jobType: MetadataExtractionJobType;
  run: () => Promise<{ job: PublicExtractionJob }>;
};

export function ExtractionActions({
  workspaceId,
  salesforceConnectionId,
  jobs,
}: ExtractionActionsProps) {
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  const activeByType = useMemo(() => {
    const map = new Map<MetadataExtractionJobType, PublicExtractionJob>();
    for (const job of jobs) {
      if (job.status === "pending" || job.status === "processing") {
        map.set(job.jobType, job);
      }
    }
    return map;
  }, [jobs]);

  const body = useMemo(
    () =>
      salesforceConnectionId
        ? { workspaceId, salesforceConnectionId }
        : null,
    [salesforceConnectionId, workspaceId],
  );

  const actions: ActionConfig[] = [
    {
      title: "Objects & Fields",
      description: "Extract object, field, and relationship metadata",
      jobType: "object_metadata",
      run: () => startObjectMetadataExtract(body!),
    },
    {
      title: "Apex Metadata",
      description: "Extract Apex classes and triggers",
      jobType: "apex_metadata",
      run: () => startApexMetadataExtract(body!),
    },
    {
      title: "Flow Metadata",
      description: "Extract Flow definitions and versions",
      jobType: "flow_metadata",
      run: () => startFlowMetadataExtract(body!),
    },
    {
      title: "Security Metadata",
      description: "Extract profiles, permission sets, and groups",
      jobType: "security_metadata",
      run: () => startSecurityMetadataExtract(body!),
    },
    {
      title: "LWC Metadata",
      description: "Extract Lightning Web Component bundles and resources",
      jobType: "lwc_metadata",
      run: () => startLwcMetadataExtract(body!),
    },
  ];

  const runAllMutation = useMutation({
    mutationFn: async () => {
      if (!body) {
        throw new Error("Missing workspace context");
      }
      for (const action of actions) {
        if (!activeByType.has(action.jobType)) {
          await action.run();
        }
      }
    },
    onSuccess: async () => {
      setError(null);
      await queryClient.invalidateQueries({ queryKey: ["metadata", "jobs", workspaceId] });
      await queryClient.invalidateQueries({ queryKey: ["metadata", "snapshots", workspaceId] });
    },
    onError: (err) => {
      const message =
        err instanceof ApiClientError ? err.message : "Failed to start full extraction";
      setError(message);
    },
  });

  const mutation = useMutation({
    mutationFn: (action: ActionConfig) => action.run(),
    onSuccess: async () => {
      setError(null);
      await queryClient.invalidateQueries({ queryKey: ["metadata", "jobs", workspaceId] });
      await queryClient.invalidateQueries({ queryKey: ["metadata", "snapshots", workspaceId] });
    },
    onError: (err) => {
      const message =
        err instanceof ApiClientError
          ? err.message
          : "Failed to start extraction";
      setError(message);
    },
  });

  if (!salesforceConnectionId) {
    return (
      <Alert>
        Connect a Salesforce organization to start metadata extraction.
      </Alert>
    );
  }

  return (
    <Card className="rounded-2xl border-border/80 shadow-sm">
      <CardHeader className="border-b border-border/60 pb-4">
        <CardTitle className="text-lg">Run metadata extraction</CardTitle>
        <CardDescription>
          Queue jobs for this org. Only one active job per metadata type at a time.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {error ? <Alert variant="destructive">{error}</Alert> : null}
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="outline"
            className="border-teal-200 text-teal-900 hover:bg-teal-50"
            disabled={runAllMutation.isPending || mutation.isPending || activeByType.size === actions.length}
            onClick={() => runAllMutation.mutate()}
          >
            {runAllMutation.isPending ? <Loader2 className="animate-spin" /> : <RefreshCw />}
            Run all extractions
          </Button>
          <span className="text-xs text-muted-foreground">
            Queues each category that does not already have an active job.
          </span>
        </div>
        <div className="grid gap-3 lg:grid-cols-2">
          {actions.map((action) => {
            const activeJob = activeByType.get(action.jobType);
            const isRunning = mutation.isPending && mutation.variables?.jobType === action.jobType;
            return (
              <div
                key={action.jobType}
                className="rounded-xl border border-border/80 bg-muted/20 p-4 transition-colors hover:border-teal-200/80 hover:bg-teal-50/30"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium">{action.title}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{action.description}</p>
                  </div>
                  {activeJob ? (
                    <Badge variant="warning">
                      {activeJob.status === "processing" ? "Processing" : "Queued"}
                    </Badge>
                  ) : null}
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <Button
                    size="sm"
                    className="bg-teal-600 text-white hover:bg-teal-700"
                    disabled={Boolean(activeJob) || mutation.isPending}
                    onClick={() => mutation.mutate(action)}
                  >
                    {isRunning ? <Loader2 className="animate-spin" /> : <RefreshCw />}
                    {activeJob ? "Job active" : "Start extraction"}
                  </Button>
                  {activeJob ? (
                    <span className="text-xs text-muted-foreground">
                      {activeJob.progressPercent}% · Job {activeJob.id.slice(-6)}
                    </span>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}