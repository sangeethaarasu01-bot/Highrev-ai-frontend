"use client";

import { useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchMetadataSnapshots } from "@/lib/api/metadata";
import type { PublicSnapshot } from "@/lib/api/types";

export function useObjectMetadataSnapshots(
  workspaceId: string | null,
  salesforceConnectionId: string | null,
) {
  const query = useQuery({
    queryKey: ["metadata", "snapshots", workspaceId, salesforceConnectionId, "object_metadata"],
    queryFn: () =>
      fetchMetadataSnapshots(workspaceId!, {
        salesforceConnectionId: salesforceConnectionId ?? undefined,
        limit: 100,
      }),
    enabled: Boolean(workspaceId),
  });

  const objectSnapshots = useMemo(() => {
    const snapshots = query.data?.snapshots ?? [];
    return snapshots.filter(
      (snapshot): snapshot is PublicSnapshot =>
        snapshot.snapshotKind === "object_metadata" &&
        (snapshot.status === "completed" || snapshot.status === "failed_partial"),
    );
  }, [query.data?.snapshots]);

  return {
    ...query,
    objectSnapshots,
    defaultSnapshotId: objectSnapshots[0]?.id ?? null,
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