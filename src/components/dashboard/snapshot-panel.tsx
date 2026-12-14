"use client";

import { AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDateTime, formatNumber, snapshotKindLabel } from "@/lib/format";
import {
  isSnapshotSuccessfulDisplay,
  snapshotStatusDescription,
} from "@/lib/snapshot-summary";
import type { PublicSnapshot } from "@/lib/api/types";

type SnapshotPanelProps = {
  snapshots: PublicSnapshot[];
  selectedSnapshotId: string | null;
  onSelectSnapshot: (snapshotId: string) => void;
};

export function SnapshotPanel({
  snapshots,
  selectedSnapshotId,
  onSelectSnapshot,
}: SnapshotPanelProps) {
  const selected =
    snapshots.find((snapshot) => snapshot.id === selectedSnapshotId) ?? snapshots[0];

  return (
    <Card className="h-full rounded-2xl border-border/80 shadow-sm">
      <CardHeader className="flex flex-col gap-3 border-b border-border/60 sm:flex-row sm:items-center sm:justify-between">
        <CardTitle className="text-lg">Latest snapshot</CardTitle>
        {snapshots.length > 0 ? (
          <select
            className="h-9 max-w-full rounded-lg border border-input bg-background px-3 text-sm"
            value={selected?.id ?? ""}
            onChange={(event) => onSelectSnapshot(event.target.value)}
            aria-label="Select snapshot"
          >
            {snapshots.map((snapshot) => (
              <option key={snapshot.id} value={snapshot.id}>
                v{snapshot.version} · {snapshotKindLabel(snapshot.snapshotKind)} ·{" "}
                {snapshotStatusDescription(snapshot.status)}
              </option>
            ))}
          </select>
        ) : null}
      </CardHeader>
      <CardContent>
        {!selected ? (
          <p className="text-sm text-muted-foreground">No snapshots available yet.</p>
        ) : (
          <div className="space-y-4">
            {!isSnapshotSuccessfulDisplay(selected.status) ? (
              <SnapshotStatusWarning snapshot={selected} />
            ) : null}
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <Detail label="Snapshot ID" value={selected.id} mono />
              <Detail label="Type" value={snapshotKindLabel(selected.snapshotKind)} />
              <Detail label="Status" value={snapshotStatusDescription(selected.status)} />
              <Detail label="API version" value={selected.salesforceApiVersion} />
              <Detail label="Created" value={formatDateTime(selected.createdAt)} />
              <Detail label="Completed" value={formatDateTime(selected.completedAt)} />
            </dl>
            <div>
              <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Extracted counts
              </p>
              <p className="text-sm text-muted-foreground">{renderCounts(selected)}</p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function Detail({
  label,
  value,
  mono,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={mono ? "mt-0.5 font-mono text-xs break-all" : "mt-0.5"}>
        {value}
      </dd>
    </div>
  );
}

function SnapshotStatusWarning({ snapshot }: { snapshot: PublicSnapshot }) {
  const badgeVariant =
    snapshot.status === "failed"
      ? "destructive"
      : snapshot.status === "failed_partial"
        ? "warning"
        : "muted";

  return (
    <div className="rounded-lg border border-amber-300/50 bg-amber-50/80 px-3 py-2 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-100">
      <div className="flex flex-wrap items-center gap-2">
        <AlertTriangle className="size-4" />
        <Badge variant={badgeVariant}>{snapshotStatusDescription(snapshot.status)}</Badge>
        <span>
          {snapshot.status === "failed"
            ? "This snapshot did not complete successfully."
            : snapshot.status === "failed_partial"
              ? "This snapshot completed with partial failures."
              : "This snapshot is still processing."}
        </span>
      </div>
      {snapshot.errorSummary ? (
        <p className="mt-2 text-xs">{snapshot.errorSummary}</p>
      ) : null}
    </div>
  );
}

function renderCounts(snapshot: PublicSnapshot): string {
  switch (snapshot.snapshotKind) {
    case "object_metadata":
      return `Objects ${formatNumber(snapshot.objectCount)}, fields ${formatNumber(snapshot.fieldCount)}, relationships ${formatNumber(snapshot.relationshipCount)}, validation rules ${formatNumber(snapshot.validationRuleCount)}, record types ${formatNumber(snapshot.recordTypeCount)}, layouts ${formatNumber(snapshot.pageLayoutCount)}`;
    case "apex_metadata":
      return `Classes ${formatNumber(snapshot.apexClassCount)}, triggers ${formatNumber(snapshot.apexTriggerCount)}`;
    case "flow_metadata":
      return `Flows ${formatNumber(snapshot.flowCount)}, versions ${formatNumber(snapshot.flowVersionCount)}`;
    case "security_metadata":
      return `Profiles ${formatNumber(snapshot.profileCount)}, permission sets ${formatNumber(snapshot.permissionSetCount)}, groups ${formatNumber(snapshot.permissionSetGroupCount)}`;
    case "lwc_metadata":
      return `Bundles ${formatNumber(snapshot.lwcBundleCount)}, resources ${formatNumber(snapshot.lwcResourceCount)}`;
    default:
      return "—";
  }
}