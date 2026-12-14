"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchApexClassSource, fetchFlowSource } from "@/lib/api/metadata";
import { Skeleton } from "@/components/ui/skeleton";

export function XmlPreview({ xml }: { xml?: string }) {
  if (!xml) {
    return <p className="text-muted-foreground">No preview available.</p>;
  }
  return (
    <pre className="max-h-96 overflow-auto rounded-lg bg-zinc-950 p-3 text-xs text-zinc-100">
      {xml}
    </pre>
  );
}

export function ApexClassSourcePreview({
  workspaceId,
  classId,
  enabled,
}: {
  workspaceId: string;
  classId: string;
  enabled: boolean;
}) {
  const query = useQuery({
    queryKey: ["apex-class-source", workspaceId, classId],
    queryFn: () => fetchApexClassSource(workspaceId, classId),
    enabled,
  });

  if (!enabled) {
    return <p className="text-muted-foreground">Select a class to preview source.</p>;
  }
  if (query.isLoading) {
    return <Skeleton className="h-32 w-full" />;
  }
  if (query.isError || !query.data?.sourceCode) {
    return <p className="text-muted-foreground">Source not available for this class.</p>;
  }
  return <XmlPreview xml={query.data.sourceCode} />;
}

export function FlowSourcePreview({
  workspaceId,
  flowId,
  enabled,
}: {
  workspaceId: string;
  flowId: string;
  enabled: boolean;
}) {
  const query = useQuery({
    queryKey: ["flow-source", workspaceId, flowId],
    queryFn: () => fetchFlowSource(workspaceId, flowId),
    enabled,
  });

  if (!enabled) {
    return <p className="text-muted-foreground">Select a flow to preview metadata.</p>;
  }
  if (query.isLoading) {
    return <Skeleton className="h-32 w-full" />;
  }
  const xml = query.data?.source?.metadataXml ?? query.data?.source?.sourceCode;
  if (query.isError || !xml) {
    return <p className="text-muted-foreground">Source not available for this flow.</p>;
  }
  return <XmlPreview xml={xml} />;
}

export function KeyValueList({
  entries,
}: {
  entries: { label: string; value?: string | number | boolean | null }[];
}) {
  return (
    <dl className="space-y-2">
      {entries.map((entry) => (
        <div key={entry.label}>
          <dt className="text-xs text-muted-foreground">{entry.label}</dt>
          <dd className="font-mono text-xs break-all">
            {entry.value === undefined || entry.value === null || entry.value === ""
              ? "—"
              : String(entry.value)}
          </dd>
        </div>
      ))}
    </dl>
  );
}