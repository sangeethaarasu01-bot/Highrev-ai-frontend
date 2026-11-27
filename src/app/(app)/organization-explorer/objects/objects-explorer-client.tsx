"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { RefreshCw, Search } from "lucide-react";
import { ApiClientError } from "@/lib/api-client";
import { fetchMetadataObjects } from "@/lib/api/metadata";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { PaginationControls } from "@/components/explorer/pagination-controls";
import { ObjectList } from "@/components/explorer/objects/object-list";
import { ObjectDetailsPanel } from "@/components/explorer/objects/object-details-panel";
import {
  filterObjectsByLabelOrApiName,
  resolveServerApiNameFilter,
  toCustomQuery,
  type ObjectKindFilter,
} from "@/lib/object-explorer-utils";
import { formatNumber, snapshotKindLabel } from "@/lib/format";
import { snapshotStatusDescription } from "@/lib/snapshot-summary";
import { useWorkspaceContext } from "@/hooks/use-workspace-context";
import {
  useObjectMetadataSnapshots,
  useSyncSnapshotSelection,
} from "@/hooks/use-object-metadata-snapshot";

type ExplorerTab = "overview" | "fields" | "relationships";

export function ObjectsExplorerClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const {
    workspaceId,
    salesforceConnectionId,
    activeConnection,
    activeWorkspace,
  } = useWorkspaceContext();

  const snapshotId = searchParams.get("snapshotId");
  const selectedObjectId = searchParams.get("objectId");
  const tab = (searchParams.get("tab") as ExplorerTab | null) ?? "overview";

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [kindFilter, setKindFilter] = useState<ObjectKindFilter>("all");
  const [page, setPage] = useState(1);

  const { objectSnapshots, defaultSnapshotId, isLoading: snapshotsLoading } =
    useObjectMetadataSnapshots(workspaceId, salesforceConnectionId);

  const setSnapshotId = useCallback(
    (value: string | null) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value) {
        params.set("snapshotId", value);
      } else {
        params.delete("snapshotId");
      }
      params.delete("objectId");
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

  const serverApiName = useMemo(
    () => resolveServerApiNameFilter(debouncedSearch),
    [debouncedSearch],
  );

  const objectListBase = {
    workspaceId: workspaceId!,
    snapshotId: snapshotId ?? undefined,
    salesforceConnectionId: salesforceConnectionId ?? undefined,
  };

  const objectsQuery = useQuery({
    queryKey: [
      "metadata",
      "objects",
      workspaceId,
      snapshotId,
      salesforceConnectionId,
      kindFilter,
      serverApiName,
      page,
    ],
    queryFn: () =>
      fetchMetadataObjects({
        ...objectListBase,
        custom: toCustomQuery(kindFilter),
        apiName: serverApiName,
        page,
        limit: 25,
      }),
    enabled: Boolean(workspaceId && snapshotId),
  });

  const totalCountQuery = useQuery({
    queryKey: ["metadata", "objects-count", workspaceId, snapshotId, salesforceConnectionId, "all"],
    queryFn: () =>
      fetchMetadataObjects({
        ...objectListBase,
        page: 1,
        limit: 1,
      }),
    enabled: Boolean(workspaceId && snapshotId),
  });

  const standardCountQuery = useQuery({
    queryKey: [
      "metadata",
      "objects-count",
      workspaceId,
      snapshotId,
      salesforceConnectionId,
      "standard",
    ],
    queryFn: () =>
      fetchMetadataObjects({
        ...objectListBase,
        custom: false,
        page: 1,
        limit: 1,
      }),
    enabled: Boolean(workspaceId && snapshotId),
  });

  const customCountQuery = useQuery({
    queryKey: [
      "metadata",
      "objects-count",
      workspaceId,
      snapshotId,
      salesforceConnectionId,
      "custom",
    ],
    queryFn: () =>
      fetchMetadataObjects({
        ...objectListBase,
        custom: true,
        page: 1,
        limit: 1,
      }),
    enabled: Boolean(workspaceId && snapshotId),
  });

  const visibleObjects = useMemo(() => {
    const objects = objectsQuery.data?.objects ?? [];
    return filterObjectsByLabelOrApiName(objects, debouncedSearch, serverApiName);
  }, [debouncedSearch, objectsQuery.data?.objects, serverApiName]);

  const objectsError =
    objectsQuery.error instanceof ApiClientError ? objectsQuery.error.message : null;

  const updateObjectSelection = (objectId: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("objectId", objectId);
    if (!params.get("tab")) {
      params.set("tab", "overview");
    }
    router.replace(`${pathname}?${params.toString()}`);
  };

  const updateTab = (nextTab: ExplorerTab) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", nextTab);
    router.replace(`${pathname}?${params.toString()}`);
  };

  const refreshExplorer = async () => {
    await queryClient.invalidateQueries({ queryKey: ["metadata", "objects"] });
    await queryClient.invalidateQueries({ queryKey: ["metadata", "object"] });
    await queryClient.invalidateQueries({ queryKey: ["metadata", "object-fields"] });
    await queryClient.invalidateQueries({ queryKey: ["metadata", "relationships"] });
  };

  if (!workspaceId) {
    return <Alert>No workspace available.</Alert>;
  }

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Objects &amp; Fields</h1>
        <p className="text-sm text-muted-foreground">
          Browse extracted Salesforce object, field, and relationship metadata for your connected
          organization.
        </p>
      </header>

      <Card>
        <CardContent className="grid gap-3 pt-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <MetaItem
            label="Workspace"
            value={activeWorkspace?.workspaceName ?? workspaceId}
          />
          <MetaItem
            label="Salesforce organization"
            value={activeConnection?.organizationName ?? "Not connected"}
          />
          <div className="sm:col-span-2">
            <label className="text-xs text-muted-foreground" htmlFor="snapshot-select">
              Object metadata snapshot
            </label>
            <select
              id="snapshot-select"
              className="mt-1 h-9 w-full rounded-lg border border-input bg-background px-2 text-sm"
              value={snapshotId ?? ""}
              disabled={snapshotsLoading || objectSnapshots.length === 0}
              onChange={(event) => setSnapshotId(event.target.value || null)}
            >
              {objectSnapshots.length === 0 ? (
                <option value="">No object metadata snapshot</option>
              ) : (
                objectSnapshots.map((snapshot) => (
                  <option key={snapshot.id} value={snapshot.id}>
                    v{snapshot.version} · {snapshotKindLabel(snapshot.snapshotKind)} ·{" "}
                    {snapshotStatusDescription(snapshot.status)}
                  </option>
                ))
              )}
            </select>
          </div>
        </CardContent>
      </Card>

      {!snapshotId ? (
        <Alert>
          Select or create an object metadata snapshot (run extraction from Overview) to explore
          objects.
        </Alert>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <CountCard
              label="Total objects"
              value={totalCountQuery.data?.pagination.total}
              loading={totalCountQuery.isLoading}
            />
            <CountCard
              label="Standard objects"
              value={standardCountQuery.data?.pagination.total}
              loading={standardCountQuery.isLoading}
            />
            <CountCard
              label="Custom objects"
              value={customCountQuery.data?.pagination.total}
              loading={customCountQuery.isLoading}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-[minmax(280px,360px)_1fr]">
            <Card>
              <CardHeader className="space-y-3">
                <CardTitle className="text-base">Objects</CardTitle>
                <div className="flex flex-col gap-2">
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
                    <Input
                      value={searchInput}
                      onChange={(event) => {
                        setSearchInput(event.target.value);
                        setPage(1);
                      }}
                      placeholder="Search label or API name"
                      className="pl-8"
                      aria-label="Search objects"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <FilterButton
                      active={kindFilter === "all"}
                      onClick={() => {
                        setKindFilter("all");
                        setPage(1);
                      }}
                    >
                      All
                    </FilterButton>
                    <FilterButton
                      active={kindFilter === "standard"}
                      onClick={() => {
                        setKindFilter("standard");
                        setPage(1);
                      }}
                    >
                      Standard
                    </FilterButton>
                    <FilterButton
                      active={kindFilter === "custom"}
                      onClick={() => {
                        setKindFilter("custom");
                        setPage(1);
                      }}
                    >
                      Custom
                    </FilterButton>
                    <Button variant="outline" size="sm" onClick={() => void refreshExplorer()}>
                      <RefreshCw />
                      Refresh
                    </Button>
                  </div>
                  {!serverApiName && debouncedSearch.trim() ? (
                    <p className="text-xs text-muted-foreground">
                      Label matches apply to the current results page. Use an API name token for
                      exact server filtering.
                    </p>
                  ) : null}
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <ObjectList
                  objects={visibleObjects}
                  selectedObjectId={selectedObjectId}
                  onSelect={updateObjectSelection}
                  isLoading={objectsQuery.isLoading}
                  errorMessage={objectsError}
                />
                <PaginationControls
                  page={page}
                  totalPages={objectsQuery.data?.pagination.totalPages ?? 1}
                  total={objectsQuery.data?.pagination.total ?? 0}
                  onPageChange={setPage}
                  disabled={objectsQuery.isLoading}
                />
              </CardContent>
            </Card>

            <ObjectDetailsPanel
              workspaceId={workspaceId}
              snapshotId={snapshotId}
              salesforceConnectionId={salesforceConnectionId}
              objectId={selectedObjectId}
              tab={tab === "fields" || tab === "relationships" ? tab : "overview"}
              onTabChange={updateTab}
            />
          </div>
        </>
      )}
    </div>
  );
}

function MetaItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-0.5 font-medium">{value}</p>
    </div>
  );
}

function CountCard({
  label,
  value,
  loading,
}: {
  label: string;
  value?: number;
  loading?: boolean;
}) {
  return (
    <Card>
      <CardContent className="pt-4">
        <p className="text-xs text-muted-foreground">{label}</p>
        {loading ? (
          <Skeleton className="mt-2 h-7 w-16" />
        ) : (
          <p className="mt-1 text-2xl font-semibold">{formatNumber(value)}</p>
        )}
      </CardContent>
    </Card>
  );
}

function FilterButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Button variant={active ? "default" : "outline"} size="sm" onClick={onClick}>
      {children}
    </Button>
  );
}