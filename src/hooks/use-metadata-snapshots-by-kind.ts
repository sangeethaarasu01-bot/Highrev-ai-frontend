"use client";

import { useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchMetadataSnapshots } from "@/lib/api/metadata";
import type { PublicSnapshot, SnapshotKind } from "@/lib/api/types";

export function useMetadataSnapshotsByKind(
  workspaceId: string | null,
  salesforceConnectionId: string | null,
  snapshotKind: SnapshotKind,
) {
  const query = useQuery({
    queryKey: [
      "metadata",
      "snapshots",
      workspaceId,
      salesforceConnectionId,
      snapshotKind,
    ],
    queryFn: () =>
      fetchMetadataSnapshots(workspaceId!, {
        salesforceConnectionId: salesforceConnectionId ?? undefined,
        limit: 100,
      }),
    enabled: Boolean(workspaceId),
  });

  const snapshots = useMemo(() => {
    const rows = query.data?.snapshots ?? [];
    return rows.filter(
      (snapshot): snapshot is PublicSnapshot =>
        snapshot.snapshotKind === snapshotKind &&
        (snapshot.status === "completed" || snapshot.status === "failed_partial"),
    );
  }, [query.data?.snapshots, snapshotKind]);

  return {
    ...query,
    snapshots,
    defaultSnapshotId: snapshots[0]?.id ?? null,
  };
}

export function useSyncSnapshotSelection(
  snapshotId: string | null,
  defaultSnapshotId: string | null,
  onChange: (snapshotId: string | null) => void,
) {
  useEffect(() => {
    if (snapshotId) {
      return;
    }
    if (defaultSnapshotId) {
      onChange(defaultSnapshotId);
    }
  }, [defaultSnapshotId, onChange, snapshotId]);
}