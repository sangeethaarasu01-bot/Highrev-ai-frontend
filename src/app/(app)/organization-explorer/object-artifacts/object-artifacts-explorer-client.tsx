"use client";

import { useState, type ReactNode } from "react";
import {
  fetchPageLayouts,
  fetchRecordTypes,
  fetchValidationRules,
} from "@/lib/api/metadata";
import { MetadataListExplorer } from "@/components/explorer/metadata-list-explorer";
import { KeyValueList, XmlPreview } from "@/components/explorer/metadata-detail-panel";
import { Input } from "@/components/ui/input";
import type {
  PublicPageLayoutMetadata,
  PublicRecordTypeMetadata,
  PublicValidationRuleMetadata,
} from "@/lib/api/types";

type ArtifactTab = "validationRules" | "recordTypes" | "pageLayouts";

export function ObjectArtifactsExplorerClient() {
  const [tab, setTab] = useState<ArtifactTab>("validationRules");
  const [objectFilter, setObjectFilter] = useState("");

  const filterNode = (
    <Input
      className="sm:max-w-[10rem]"
      placeholder="Object API"
      value={objectFilter}
      onChange={(event) => setObjectFilter(event.target.value)}
      aria-label="Filter by object API name"
    />
  );

  if (tab === "recordTypes") {
    return (
      <ArtifactShell tab={tab} onTab={setTab}>
        <MetadataListExplorer<PublicRecordTypeMetadata>
          snapshotKind="object_metadata"
          bannerTitle="Record types"
          entityLabel="Record types"
          queryKey="record-types"
          objectFilter={filterNode}
          filterDeps={[objectFilter]}
          columns={[
            { id: "object", header: "Object", cell: (row) => row.objectApiName },
            { id: "api", header: "API name", cell: (row) => row.apiName },
            { id: "label", header: "Label", cell: (row) => row.label ?? "—" },
            { id: "active", header: "Active", cell: (row) => String(row.active ?? "—") },
          ]}
          getRowId={(row) => row.id}
          fetchPage={async ({ workspaceId, snapshotId, salesforceConnectionId, search, page, limit }) => {
            const result = await fetchRecordTypes({
              workspaceId,
              snapshotId,
              salesforceConnectionId,
              objectApiName: objectFilter || undefined,
              apiName: search || undefined,
              page,
              limit,
            });
            return {
              rows: result.recordTypes,
              total: result.pagination.total,
              totalPages: result.pagination.totalPages,
            };
          }}
          renderDetail={(row) =>
            !row ? (
              <p className="text-muted-foreground">Select a record type.</p>
            ) : (
              <div className="space-y-3">
                <KeyValueList
                  entries={[
                    { label: "Object", value: row.objectApiName },
                    { label: "API name", value: row.apiName },
                    { label: "Status", value: row.extractionStatus },
                  ]}
                />
                <XmlPreview xml={row.metadataXmlPreview} />
              </div>
            )
          }
        />
      </ArtifactShell>
    );
  }

  if (tab === "pageLayouts") {
    return (
      <ArtifactShell tab={tab} onTab={setTab}>
        <MetadataListExplorer<PublicPageLayoutMetadata>
          snapshotKind="object_metadata"
          bannerTitle="Page layouts"
          entityLabel="Page layouts"
          queryKey="page-layouts"
          objectFilter={filterNode}
          filterDeps={[objectFilter]}
          columns={[
            { id: "object", header: "Object", cell: (row) => row.objectApiName },
            { id: "api", header: "Layout", cell: (row) => row.apiName },
            { id: "type", header: "Type", cell: (row) => row.layoutType ?? "—" },
          ]}
          getRowId={(row) => row.id}
          fetchPage={async ({ workspaceId, snapshotId, salesforceConnectionId, search, page, limit }) => {
            const result = await fetchPageLayouts({
              workspaceId,
              snapshotId,
              salesforceConnectionId,
              objectApiName: objectFilter || undefined,
              apiName: search || undefined,
              page,
              limit,
            });
            return {
              rows: result.pageLayouts,
              total: result.pagination.total,
              totalPages: result.pagination.totalPages,
            };
          }}
          renderDetail={(row) =>
            !row ? (
              <p className="text-muted-foreground">Select a layout.</p>
            ) : (
              <div className="space-y-3">
                <KeyValueList
                  entries={[
                    { label: "Object", value: row.objectApiName },
                    { label: "Layout", value: row.apiName },
                    { label: "Type", value: row.layoutType },
                  ]}
                />
                <XmlPreview xml={row.metadataXmlPreview} />
              </div>
            )
          }
        />
      </ArtifactShell>
    );
  }

  return (
    <ArtifactShell tab={tab} onTab={setTab}>
      <MetadataListExplorer<PublicValidationRuleMetadata>
        snapshotKind="object_metadata"
        bannerTitle="Validation rules"
        entityLabel="Validation rules"
        queryKey="validation-rules"
        objectFilter={filterNode}
        filterDeps={[objectFilter]}
        columns={[
          { id: "object", header: "Object", cell: (row) => row.objectApiName },
          { id: "api", header: "Rule", cell: (row) => row.apiName },
          { id: "active", header: "Active", cell: (row) => String(row.active) },
          { id: "message", header: "Error message", cell: (row) => row.errorMessage ?? "—" },
        ]}
        getRowId={(row) => row.id}
        fetchPage={async ({ workspaceId, snapshotId, salesforceConnectionId, search, page, limit }) => {
          const result = await fetchValidationRules({
            workspaceId,
            snapshotId,
            salesforceConnectionId,
            objectApiName: objectFilter || undefined,
            apiName: search || undefined,
            page,
            limit,
          });
          return {
            rows: result.validationRules,
            total: result.pagination.total,
            totalPages: result.pagination.totalPages,
          };
        }}
        renderDetail={(row) =>
          !row ? (
            <p className="text-muted-foreground">Select a validation rule.</p>
          ) : (
            <div className="space-y-3">
              <KeyValueList
                entries={[
                  { label: "Object", value: row.objectApiName },
                  { label: "Rule", value: row.apiName },
                  { label: "Active", value: row.active },
                  { label: "Error field", value: row.errorDisplayField },
                  { label: "Extraction", value: row.extractionStatus },
                ]}
              />
              <XmlPreview xml={row.metadataXmlPreview} />
            </div>
          )
        }
      />
    </ArtifactShell>
  );
}

function ArtifactShell({
  tab,
  onTab,
  children,
}: {
  tab: ArtifactTab;
  onTab: (tab: ArtifactTab) => void;
  children: ReactNode;
}) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["validationRules", "Validation rules"],
            ["recordTypes", "Record types"],
            ["pageLayouts", "Page layouts"],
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
      {children}
    </div>
  );
}