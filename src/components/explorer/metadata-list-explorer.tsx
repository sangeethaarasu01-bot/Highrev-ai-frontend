"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { ApiClientError } from "@/lib/api-client";
import { Alert } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { PaginationControls } from "@/components/explorer/pagination-controls";
import { MetadataSnapshotBanner } from "@/components/explorer/metadata-snapshot-banner";
import {
  useMetadataSnapshotsByKind,
  useSyncSnapshotSelection,
} from "@/hooks/use-metadata-snapshots-by-kind";
import { useWorkspaceContext } from "@/hooks/use-workspace-context";
import type { SnapshotKind } from "@/lib/api/types";

export type MetadataListColumn<TRow> = {
  id: string;
  header: string;
  cell: (row: TRow) => ReactNode;
  className?: string;
};

type MetadataListExplorerProps<TRow> = {
  snapshotKind: SnapshotKind;
  bannerTitle: string;
  entityLabel: string;
  queryKey: string;
  columns: MetadataListColumn<TRow>[];
  getRowId: (row: TRow) => string;
  fetchPage: (input: {
    workspaceId: string;
    snapshotId: string;
    salesforceConnectionId?: string;
    search: string;
    page: number;
    limit: number;
  }) => Promise<{ rows: TRow[]; total: number; totalPages: number }>;
  renderDetail?: (row: TRow | null, context: { workspaceId: string }) => ReactNode;
  objectFilter?: ReactNode;
  filterDeps?: unknown[];
};

const PAGE_SIZE = 25;

export function MetadataListExplorer<TRow>({
  snapshotKind,
  bannerTitle,
  entityLabel,
  queryKey,
  columns,
  getRowId,
  fetchPage,
  renderDetail,
  objectFilter,
  filterDeps = [],
}: MetadataListExplorerProps<TRow>) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { workspaceId, salesforceConnectionId, activeConnection, activeWorkspace } =
    useWorkspaceContext();

  const snapshotId = searchParams.get("snapshotId");
  const selectedId = searchParams.get("selectedId");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);

  const { snapshots, defaultSnapshotId, isLoading: snapshotsLoading } =
    useMetadataSnapshotsByKind(workspaceId, salesforceConnectionId, snapshotKind);

  const setSnapshotId = useCallback(
    (value: string | null) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value) {
        params.set("snapshotId", value);
      } else {
        params.delete("snapshotId");
      }
      params.delete("selectedId");
      router.replace(`${pathname}?${params.toString()}`);
      setPage(1);
    },
    [pathname, router, searchParams],
  );

  useSyncSnapshotSelection(snapshotId, defaultSnapshotId, setSnapshotId);

  useEffect(() => {
    const handle = window.setTimeout(() => setDebouncedSearch(searchInput), 300);
    return () => window.clearTimeout(handle);
  }, [searchInput]);

  const effectiveSnapshotId = snapshotId ?? defaultSnapshotId;

  const listQuery = useQuery({
    queryKey: [
      "metadata-explorer",
      queryKey,
      workspaceId,
      effectiveSnapshotId,
      salesforceConnectionId,
      debouncedSearch,
      page,
      ...filterDeps,
    ],
    queryFn: () =>
      fetchPage({
        workspaceId: workspaceId!,
        snapshotId: effectiveSnapshotId!,
        salesforceConnectionId: salesforceConnectionId ?? undefined,
        search: debouncedSearch,
        page,
        limit: PAGE_SIZE,
      }),
    enabled: Boolean(workspaceId && effectiveSnapshotId),
  });

  const rows = listQuery.data?.rows ?? [];
  const selectedRow = useMemo(
    () => rows.find((row) => getRowId(row) === selectedId) ?? null,
    [getRowId, rows, selectedId],
  );

  const selectRow = useCallback(
    (id: string | null) => {
      const params = new URLSearchParams(searchParams.toString());
      if (id) {
        params.set("selectedId", id);
      } else {
        params.delete("selectedId");
      }
      router.replace(`${pathname}?${params.toString()}`);
    },
    [pathname, router, searchParams],
  );

  if (!workspaceId || !activeWorkspace) {
    return <Alert>Select a workspace to browse extracted metadata.</Alert>;
  }

  if (!activeConnection) {
    return (
      <Alert variant="warning">
        Connect a Salesforce organization to view {entityLabel} in Organization Explorer.
      </Alert>
    );
  }

  const listError =
    listQuery.error instanceof ApiClientError
      ? listQuery.error.message
      : listQuery.error
        ? "Failed to load metadata."
        : null;

  return (
    <div className="space-y-4">
      <MetadataSnapshotBanner
        snapshotKind={snapshotKind}
        title={bannerTitle}
        snapshots={snapshots}
        snapshotId={effectiveSnapshotId}
        onSnapshotChange={setSnapshotId}
        isLoading={snapshotsLoading}
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_minmax(18rem,24rem)]">
        <Card className="rounded-2xl border-border/80 shadow-sm">
          <CardHeader className="flex flex-col gap-3 border-b border-border/60 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="text-base">{entityLabel}</CardTitle>
            <div className="flex w-full flex-col gap-2 sm:max-w-md sm:flex-row">
              {objectFilter}
              <SearchInput
                value={searchInput}
                onChange={(value) => {
                  setSearchInput(value);
                  setPage(1);
                }}
              />
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {listError ? <p className="p-4 text-sm text-destructive">{listError}</p> : null}
            {listQuery.isLoading ? (
              <div className="space-y-2 p-4">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : rows.length === 0 ? (
              <p className="p-4 text-sm text-muted-foreground">
                No {entityLabel.toLowerCase()} in this snapshot. Run an extraction from
                extraction history.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b bg-zinc-50 text-left text-xs uppercase tracking-wide text-zinc-500">
                    <tr>
                      {columns.map((column) => (
                        <th key={column.id} className={`px-4 py-3 ${column.className ?? ""}`}>
                          {column.header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => {
                      const id = getRowId(row);
                      const active = id === selectedId;
                      return (
                        <tr
                          key={id}
                          className={`cursor-pointer border-b border-zinc-100 hover:bg-zinc-50 ${active ? "bg-teal-50/80" : ""}`}
                          onClick={() => selectRow(id)}
                        >
                          {columns.map((column) => (
                            <td
                              key={column.id}
                              className={`px-4 py-3 align-top ${column.className ?? ""}`}
                            >
                              {column.cell(row)}
                            </td>
                          ))}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
            {listQuery.data ? (
              <div className="border-t p-4">
                <PaginationControls
                  page={page}
                  total={listQuery.data.total}
                  totalPages={listQuery.data.totalPages}
                  onPageChange={setPage}
                />
              </div>
            ) : null}
          </CardContent>
        </Card>

        {renderDetail ? (
          <Card className="h-fit rounded-2xl border-border/80 shadow-sm">
            <CardHeader className="border-b border-border/60">
              <CardTitle className="text-base">Details</CardTitle>
            </CardHeader>
            <CardContent className="p-4 text-sm">
              {renderDetail(selectedRow, { workspaceId })}
            </CardContent>
          </Card>
        ) : null}
      </div>
    </div>
  );
}

function SearchInput({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="relative w-full">
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        className="pl-9"
        placeholder="Search API name…"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label="Search metadata"
      />
    </div>
  );
}