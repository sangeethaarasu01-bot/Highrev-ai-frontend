"use client";

import { useState } from "react";
import { fetchLwcBundles, fetchLwcResources } from "@/lib/api/metadata";
import { MetadataListExplorer } from "@/components/explorer/metadata-list-explorer";
import { KeyValueList, XmlPreview } from "@/components/explorer/metadata-detail-panel";
import type { PublicLwcBundleMetadata, PublicLwcResourceMetadata } from "@/lib/api/types";

type LwcTab = "bundles" | "resources";

export function LwcExplorerClient() {
  const [tab, setTab] = useState<LwcTab>("bundles");

  if (tab === "resources") {
    return (
      <div className="space-y-3">
        <LwcTabBar tab={tab} onTab={setTab} />
        <MetadataListExplorer<PublicLwcResourceMetadata>
          snapshotKind="lwc_metadata"
          bannerTitle="LWC resources"
          entityLabel="Resources"
          queryKey="lwc-resources"
          columns={[
            { id: "path", header: "File", cell: (row) => row.filePath },
            { id: "format", header: "Format", cell: (row) => row.format ?? "—" },
            { id: "bundle", header: "Bundle ID", cell: (row) => row.bundleSalesforceId },
          ]}
          getRowId={(row) => row.id}
          fetchPage={async ({ workspaceId, snapshotId, salesforceConnectionId, page, limit }) => {
            const result = await fetchLwcResources({
              workspaceId,
              snapshotId,
              salesforceConnectionId,
              page,
              limit,
            });
            return {
              rows: result.resources,
              total: result.pagination.total,
              totalPages: result.pagination.totalPages,
            };
          }}
          renderDetail={(row) =>
            !row ? (
              <p className="text-muted-foreground">Select a resource.</p>
            ) : (
              <div className="space-y-3">
                <KeyValueList
                  entries={[
                    { label: "File path", value: row.filePath },
                    { label: "Bundle", value: row.bundleSalesforceId },
                  ]}
                />
                <XmlPreview xml={row.sourcePreview} />
              </div>
            )
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <LwcTabBar tab={tab} onTab={setTab} />
      <MetadataListExplorer<PublicLwcBundleMetadata>
        snapshotKind="lwc_metadata"
        bannerTitle="Lightning Web Components"
        entityLabel="Bundles"
        queryKey="lwc-bundles"
        columns={[
          { id: "name", header: "Developer name", cell: (row) => row.developerName },
          { id: "label", header: "Label", cell: (row) => row.masterLabel ?? "—" },
          { id: "api", header: "API", cell: (row) => row.apiVersion ?? "—" },
          { id: "resources", header: "Resources", cell: (row) => row.resourceCount ?? "—" },
        ]}
        getRowId={(row) => row.id}
        fetchPage={async ({ workspaceId, snapshotId, salesforceConnectionId, page, limit }) => {
          const result = await fetchLwcBundles({
            workspaceId,
            snapshotId,
            salesforceConnectionId,
            page,
            limit,
          });
          return {
            rows: result.bundles,
            total: result.pagination.total,
            totalPages: result.pagination.totalPages,
          };
        }}
        renderDetail={(row) =>
          !row ? (
            <p className="text-muted-foreground">Select a bundle.</p>
          ) : (
            <KeyValueList
              entries={[
                { label: "Developer name", value: row.developerName },
                { label: "Exposed", value: row.isExposed },
                { label: "Resources", value: row.resourceCount },
                { label: "Snapshot", value: row.snapshotId },
              ]}
            />
          )
        }
      />
    </div>
  );
}

function LwcTabBar({ tab, onTab }: { tab: LwcTab; onTab: (tab: LwcTab) => void }) {
  return (
    <div className="flex gap-2">
      {(
        [
          ["bundles", "Bundles"],
          ["resources", "Resources"],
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