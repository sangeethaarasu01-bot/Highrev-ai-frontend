"use client";

import { fetchFlows } from "@/lib/api/metadata";
import { MetadataListExplorer } from "@/components/explorer/metadata-list-explorer";
import { FlowSourcePreview, KeyValueList } from "@/components/explorer/metadata-detail-panel";
import type { PublicFlowMetadata } from "@/lib/api/types";

export function FlowsExplorerClient() {
  return (
    <MetadataListExplorer<PublicFlowMetadata>
      snapshotKind="flow_metadata"
      bannerTitle="Flows"
      entityLabel="Flows"
      queryKey="flows"
      columns={[
        { id: "api", header: "API name", cell: (row) => row.apiName },
        { id: "label", header: "Label", cell: (row) => row.label ?? "—" },
        { id: "type", header: "Process type", cell: (row) => row.processType ?? "—" },
        { id: "status", header: "Status", cell: (row) => row.status ?? "—" },
        { id: "trigger", header: "Trigger object", cell: (row) => row.triggerObject ?? "—" },
      ]}
      getRowId={(row) => row.id}
      fetchPage={async ({ workspaceId, snapshotId, salesforceConnectionId, search, page, limit }) => {
        const result = await fetchFlows({
          workspaceId,
          snapshotId,
          salesforceConnectionId,
          apiName: search || undefined,
          page,
          limit,
        });
        return {
          rows: result.flows,
          total: result.pagination.total,
          totalPages: result.pagination.totalPages,
        };
      }}
      renderDetail={(row, { workspaceId }) =>
        !row ? (
          <p className="text-muted-foreground">Select a flow.</p>
        ) : (
          <div className="space-y-4">
            <KeyValueList
              entries={[
                { label: "API name", value: row.apiName },
                { label: "Label", value: row.label },
                { label: "Process type", value: row.processType },
                { label: "Active version", value: row.activeVersionNumber },
                { label: "Snapshot", value: row.snapshotId },
              ]}
            />
            <FlowSourcePreview workspaceId={workspaceId} flowId={row.id} enabled />
          </div>
        )
      }
    />
  );
}