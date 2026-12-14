"use client";

import { useState } from "react";
import { fetchApexClasses, fetchApexTriggers } from "@/lib/api/metadata";
import { MetadataListExplorer } from "@/components/explorer/metadata-list-explorer";
import {
  ApexClassSourcePreview,
  KeyValueList,
} from "@/components/explorer/metadata-detail-panel";
import { Badge } from "@/components/ui/badge";
import type { PublicApexClassMetadata, PublicApexTriggerMetadata } from "@/lib/api/types";

type ApexTab = "classes" | "triggers";

export function ApexExplorerClient() {
  const [tab, setTab] = useState<ApexTab>("classes");

  if (tab === "triggers") {
    return (
      <div className="space-y-3">
        <ApexTabBar tab={tab} onTab={setTab} />
        <MetadataListExplorer<PublicApexTriggerMetadata>
          snapshotKind="apex_metadata"
          bannerTitle="Apex triggers"
          entityLabel="Triggers"
          queryKey="apex-triggers"
          columns={[
            { id: "name", header: "Name", cell: (row) => row.name },
            { id: "object", header: "Object", cell: (row) => row.relatedObject ?? "—" },
            {
              id: "events",
              header: "Events",
              cell: (row) => row.triggerEvents?.join(", ") ?? "—",
            },
            { id: "status", header: "Status", cell: (row) => row.status ?? "—" },
          ]}
          getRowId={(row) => row.id}
          fetchPage={async ({ workspaceId, snapshotId, salesforceConnectionId, search, page, limit }) => {
            const result = await fetchApexTriggers({
              workspaceId,
              snapshotId,
              salesforceConnectionId,
              apiName: search || undefined,
              page,
              limit,
            });
            return {
              rows: result.triggers,
              total: result.pagination.total,
              totalPages: result.pagination.totalPages,
            };
          }}
          renderDetail={(row) =>
            !row ? (
              <p className="text-muted-foreground">Select a trigger.</p>
            ) : (
              <KeyValueList
                entries={[
                  { label: "API name", value: row.name },
                  { label: "Object", value: row.relatedObject },
                  { label: "Events", value: row.triggerEvents?.join(", ") },
                  { label: "Source stored", value: row.sourceCodeAvailable },
                  { label: "Snapshot", value: row.snapshotId },
                ]}
              />
            )
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <ApexTabBar tab={tab} onTab={setTab} />
      <MetadataListExplorer<PublicApexClassMetadata>
        snapshotKind="apex_metadata"
        bannerTitle="Apex classes"
        entityLabel="Classes"
        queryKey="apex-classes"
        columns={[
          { id: "name", header: "Name", cell: (row) => row.name },
          { id: "api", header: "API", cell: (row) => row.apiVersion ?? "—" },
          { id: "status", header: "Status", cell: (row) => row.status ?? "—" },
          {
            id: "source",
            header: "Source",
            cell: (row) =>
              row.sourceCodeAvailable ? (
                <Badge variant="muted">Available</Badge>
              ) : (
                "—"
              ),
          },
        ]}
        getRowId={(row) => row.id}
        fetchPage={async ({ workspaceId, snapshotId, salesforceConnectionId, search, page, limit }) => {
          const result = await fetchApexClasses({
            workspaceId,
            snapshotId,
            salesforceConnectionId,
            apiName: search || undefined,
            page,
            limit,
          });
          return {
            rows: result.classes,
            total: result.pagination.total,
            totalPages: result.pagination.totalPages,
          };
        }}
        renderDetail={(row, { workspaceId }) =>
          !row ? (
            <p className="text-muted-foreground">Select a class.</p>
          ) : (
            <div className="space-y-4">
              <KeyValueList
                entries={[
                  { label: "API name", value: row.name },
                  { label: "API version", value: row.apiVersion },
                  { label: "Valid", value: row.isValid },
                  { label: "Snapshot", value: row.snapshotId },
                ]}
              />
              <ApexClassSourcePreview
                workspaceId={workspaceId}
                classId={row.id}
                enabled={row.sourceCodeAvailable}
              />
            </div>
          )
        }
      />
    </div>
  );
}

function ApexTabBar({
  tab,
  onTab,
}: {
  tab: ApexTab;
  onTab: (tab: ApexTab) => void;
}) {
  return (
    <div className="flex gap-2">
      {(
        [
          ["classes", "Classes"],
          ["triggers", "Triggers"],
        ] as const
      ).map(([id, label]) => (
        <button
          key={id}
          type="button"
          className={`rounded-full px-3 py-1.5 text-sm font-medium ${
            tab === id ? "bg-teal-100 text-teal-900" : "bg-zinc-100 text-zinc-600"
          }`}
          onClick={() => onTab(id)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}