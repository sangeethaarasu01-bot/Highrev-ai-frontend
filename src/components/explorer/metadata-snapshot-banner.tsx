"use client";

import { snapshotKindLabel } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import type { PublicSnapshot, SnapshotKind } from "@/lib/api/types";

type MetadataSnapshotBannerProps = {
  snapshotKind: SnapshotKind;
  title: string;
  snapshots: PublicSnapshot[];
  snapshotId: string | null;
  onSnapshotChange: (snapshotId: string | null) => void;
  isLoading?: boolean;
};

export function MetadataSnapshotBanner({
  snapshotKind,
  title,
  snapshots,
  snapshotId,
  onSnapshotChange,
  isLoading,
}: MetadataSnapshotBannerProps) {
  const selected =
    snapshots.find((snapshot) => snapshot.id === snapshotId) ?? snapshots[0];

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-zinc-900">{title}</p>
          <p className="mt-1 text-xs text-zinc-500">
            Snapshot type: {snapshotKindLabel(snapshotKind)} (separate from other extraction
            types)
          </p>
        </div>
        <div className="min-w-[14rem]">
          <label className="text-xs font-medium text-zinc-600" htmlFor="explorer-snapshot">
            Snapshot
          </label>
          <select
            id="explorer-snapshot"
            className="mt-1 h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm"
            value={snapshotId ?? selected?.id ?? ""}
            onChange={(event) => onSnapshotChange(event.target.value || null)}
            disabled={isLoading || snapshots.length === 0}
          >
            {snapshots.length === 0 ? (
              <option value="">No snapshot available</option>
            ) : (
              snapshots.map((snapshot) => (
                <option key={snapshot.id} value={snapshot.id}>
                  v{snapshot.version} · {snapshot.status} · {snapshot.id.slice(-6)}
                </option>
              ))
            )}
          </select>
        </div>
      </div>
      {selected ? (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-zinc-600">
          <Badge variant="muted">ID {selected.id}</Badge>
          <span>Job {selected.extractionJobId}</span>
          <span>
            Extracted {new Date(selected.startedAt).toLocaleString()}
          </span>
          {selected.errorSummary ? (
            <span className="text-amber-700">{selected.errorSummary}</span>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}