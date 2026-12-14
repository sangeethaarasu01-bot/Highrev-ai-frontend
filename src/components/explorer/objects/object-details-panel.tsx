"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ApiClientError } from "@/lib/api-client";
import {
  fetchMetadataObject,
  fetchMetadataObjectFields,
  fetchMetadataRelationships,
} from "@/lib/api/metadata";
import type { PublicFieldMetadata, PublicObjectMetadata, RelationshipType } from "@/lib/api/types";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { TabPanel, Tabs } from "@/components/ui/tabs";
import { formatNumber } from "@/lib/format";
import { FieldsTable } from "@/components/explorer/objects/fields-table";
import { RelationshipsTable } from "@/components/explorer/objects/relationships-table";
import { FieldDetailDrawer } from "@/components/explorer/objects/field-detail-drawer";

type ObjectDetailsPanelProps = {
  workspaceId: string;
  snapshotId: string | null;
  salesforceConnectionId: string | null;
  objectId: string | null;
  tab: "overview" | "fields" | "relationships";
  onTabChange: (tab: "overview" | "fields" | "relationships") => void;
};

export function ObjectDetailsPanel({
  workspaceId,
  snapshotId,
  salesforceConnectionId,
  objectId,
  tab,
  onTabChange,
}: ObjectDetailsPanelProps) {
  const [fieldsPage, setFieldsPage] = useState(1);
  const [fieldsSearchInput, setFieldsSearchInput] = useState("");
  const [debouncedFieldsSearch, setDebouncedFieldsSearch] = useState("");
  const [fieldsDataType, setFieldsDataType] = useState("all");
  const [relationshipsPage, setRelationshipsPage] = useState(1);
  const [relationshipType, setRelationshipType] = useState<RelationshipType | "all">("all");
  const [selectedField, setSelectedField] = useState<PublicFieldMetadata | null>(null);

  useEffect(() => {
    setFieldsPage(1);
    setFieldsSearchInput("");
    setDebouncedFieldsSearch("");
    setFieldsDataType("all");
    setRelationshipsPage(1);
    setSelectedField(null);
  }, [objectId]);

  useEffect(() => {
    const handle = window.setTimeout(
      () => setDebouncedFieldsSearch(fieldsSearchInput),
      300,
    );
    return () => window.clearTimeout(handle);
  }, [fieldsSearchInput]);

  useEffect(() => {
    setFieldsPage(1);
  }, [debouncedFieldsSearch, fieldsDataType]);

  const objectQuery = useQuery({
    queryKey: ["metadata", "object", workspaceId, objectId],
    queryFn: () => fetchMetadataObject(workspaceId, objectId!),
    enabled: Boolean(objectId),
  });

  const object = objectQuery.data?.object;

  const fieldCountQuery = useQuery({
    queryKey: ["metadata", "object-fields-count", workspaceId, objectId],
    queryFn: () => fetchMetadataObjectFields(workspaceId, objectId!, { page: 1, limit: 1 }),
    enabled: Boolean(objectId) && tab === "overview",
  });

  const relationshipCountQuery = useQuery({
    queryKey: [
      "metadata",
      "object-relationship-count",
      workspaceId,
      snapshotId,
      object?.apiName,
    ],
    queryFn: () =>
      fetchMetadataRelationships({
        workspaceId,
        snapshotId: snapshotId ?? undefined,
        salesforceConnectionId: salesforceConnectionId ?? undefined,
        sourceObject: object!.apiName,
        page: 1,
        limit: 1,
      }),
    enabled: Boolean(objectId && object && snapshotId) && tab === "overview",
  });

  const fieldsQuery = useQuery({
    queryKey: [
      "metadata",
      "object-fields",
      workspaceId,
      objectId,
      fieldsPage,
      debouncedFieldsSearch,
      fieldsDataType,
    ],
    queryFn: () =>
      fetchMetadataObjectFields(workspaceId, objectId!, {
        page: fieldsPage,
        limit: 25,
        search: debouncedFieldsSearch.trim() || undefined,
        dataType: fieldsDataType === "all" ? undefined : fieldsDataType,
      }),
    enabled: Boolean(objectId) && tab === "fields",
  });

  const relationshipsQuery = useQuery({
    queryKey: [
      "metadata",
      "relationships",
      workspaceId,
      snapshotId,
      object?.apiName,
      relationshipsPage,
      relationshipType,
    ],
    queryFn: () =>
      fetchMetadataRelationships({
        workspaceId,
        snapshotId: snapshotId ?? undefined,
        salesforceConnectionId: salesforceConnectionId ?? undefined,
        sourceObject: object!.apiName,
        relationshipType: relationshipType === "all" ? undefined : relationshipType,
        page: relationshipsPage,
        limit: 25,
      }),
    enabled: Boolean(objectId && object && snapshotId) && tab === "relationships",
  });

  if (!objectId) {
    return (
      <Card className="h-full">
        <CardContent className="flex h-64 items-center justify-center text-sm text-muted-foreground">
          Select an object to view metadata details.
        </CardContent>
      </Card>
    );
  }

  if (objectQuery.isLoading) {
    return <Skeleton className="h-96 w-full rounded-xl" />;
  }

  if (objectQuery.isError) {
    const message =
      objectQuery.error instanceof ApiClientError
        ? objectQuery.error.message
        : "Failed to load object details";
    return <p className="text-sm text-destructive">{message}</p>;
  }

  if (!object) {
    return null;
  }

  const fieldCount = fieldCountQuery.data?.pagination.total;
  const relationshipCount = relationshipCountQuery.data?.pagination.total;

  return (
    <ObjectDetailsPanelContent
      object={object}
      tab={tab}
      onTabChange={onTabChange}
      fieldCount={fieldCount}
      relationshipCount={relationshipCount}
      fieldsQuery={fieldsQuery}
      relationshipsQuery={relationshipsQuery}
      fieldsPage={fieldsPage}
      setFieldsPage={setFieldsPage}
      relationshipsPage={relationshipsPage}
      setRelationshipsPage={setRelationshipsPage}
      relationshipType={relationshipType}
      setRelationshipType={setRelationshipType}
      selectedField={selectedField}
      setSelectedField={setSelectedField}
      fieldsSearchInput={fieldsSearchInput}
      setFieldsSearchInput={setFieldsSearchInput}
      fieldsDataType={fieldsDataType}
      setFieldsDataType={setFieldsDataType}
    />
  );
}

function ObjectDetailsPanelContent({
  object,
  tab,
  onTabChange,
  fieldCount,
  relationshipCount,
  fieldsQuery,
  relationshipsQuery,
  fieldsPage,
  setFieldsPage,
  relationshipsPage,
  setRelationshipsPage,
  relationshipType,
  setRelationshipType,
  selectedField,
  setSelectedField,
  fieldsSearchInput,
  setFieldsSearchInput,
  fieldsDataType,
  setFieldsDataType,
}: {
  object: PublicObjectMetadata;
  tab: "overview" | "fields" | "relationships";
  onTabChange: (tab: "overview" | "fields" | "relationships") => void;
  fieldCount?: number;
  relationshipCount?: number;
  fieldsQuery: {
    data?: import("@/lib/api/metadata").ListObjectFieldsResult;
    isLoading: boolean;
    error: unknown;
  };
  relationshipsQuery: {
    data?: import("@/lib/api/types").Paginated<"relationships", import("@/lib/api/types").PublicRelationshipMetadata>;
    isLoading: boolean;
    error: unknown;
  };
  fieldsPage: number;
  setFieldsPage: (page: number) => void;
  relationshipsPage: number;
  setRelationshipsPage: (page: number) => void;
  relationshipType: RelationshipType | "all";
  setRelationshipType: (type: RelationshipType | "all") => void;
  selectedField: PublicFieldMetadata | null;
  setSelectedField: (field: PublicFieldMetadata | null) => void;
  fieldsSearchInput: string;
  setFieldsSearchInput: (value: string) => void;
  fieldsDataType: string;
  setFieldsDataType: (value: string) => void;
}) {
  const fieldsError =
    fieldsQuery.error instanceof ApiClientError ? fieldsQuery.error.message : null;
  const relationshipsError =
    relationshipsQuery.error instanceof ApiClientError
      ? relationshipsQuery.error.message
      : null;

  const fieldsData = fieldsQuery.data;
  const relationshipsData = relationshipsQuery.data;

  return (
    <>
      <Card>
        <CardHeader className="space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <CardTitle>{object.label}</CardTitle>
              <p className="font-mono text-xs text-muted-foreground">{object.apiName}</p>
            </div>
            <Badge variant={object.custom ? "secondary" : "outline"}>
              {object.custom ? "Custom" : "Standard"}
            </Badge>
          </div>
          <Tabs
            value={tab}
            onValueChange={(value) =>
              onTabChange(value as "overview" | "fields" | "relationships")
            }
            items={[
              { value: "overview", label: "Overview" },
              { value: "fields", label: "Fields" },
              { value: "relationships", label: "Relationships" },
            ]}
          />
        </CardHeader>
        <CardContent>
          <TabPanel hidden={tab !== "overview"}>
            <ObjectOverview
              object={object}
              fieldCount={fieldCount}
              relationshipCount={relationshipCount}
            />
          </TabPanel>
          <TabPanel hidden={tab !== "fields"}>
            <FieldsTable
              fields={fieldsData?.fields ?? []}
              page={fieldsPage}
              totalPages={fieldsData?.pagination.totalPages ?? 1}
              total={fieldsData?.pagination.total ?? 0}
              onPageChange={setFieldsPage}
              search={fieldsSearchInput}
              onSearchChange={setFieldsSearchInput}
              dataType={fieldsDataType}
              onDataTypeChange={setFieldsDataType}
              serverSideFilters
              isLoading={fieldsQuery.isLoading}
              errorMessage={fieldsError}
              onSelectField={setSelectedField}
            />
          </TabPanel>
          <TabPanel hidden={tab !== "relationships"}>
            <RelationshipsTable
              relationships={relationshipsData?.relationships ?? []}
              page={relationshipsPage}
              totalPages={relationshipsData?.pagination.totalPages ?? 1}
              total={relationshipsData?.pagination.total ?? 0}
              onPageChange={setRelationshipsPage}
              relationshipType={relationshipType}
              onRelationshipTypeChange={(value) => {
                setRelationshipType(value);
                setRelationshipsPage(1);
              }}
              isLoading={relationshipsQuery.isLoading}
              errorMessage={relationshipsError}
            />
          </TabPanel>
        </CardContent>
      </Card>
      <FieldDetailDrawer field={selectedField} onClose={() => setSelectedField(null)} />
    </>
  );
}

function ObjectOverview({
  object,
  fieldCount,
  relationshipCount,
}: {
  object: PublicObjectMetadata;
  fieldCount?: number;
  relationshipCount?: number;
}) {
  return (
    <dl className="grid gap-3 text-sm sm:grid-cols-2">
      <OverviewItem label="Plural label" value={object.pluralLabel} />
      <OverviewItem label="Key prefix" value={object.keyPrefix ?? "—"} />
      <OverviewItem label="Field count" value={formatNumber(fieldCount)} />
      <OverviewItem label="Relationship count" value={formatNumber(relationshipCount)} />
      <OverviewItem label="Queryable" value={object.queryable ? "Yes" : "No"} />
      <OverviewItem label="Searchable" value={object.searchable ? "Yes" : "No"} />
      <OverviewItem label="Createable" value={object.createable ? "Yes" : "No"} />
      <OverviewItem label="Updateable" value={object.updateable ? "Yes" : "No"} />
      <OverviewItem label="Deletable" value={object.deletable ? "Yes" : "No"} />
      <OverviewItem label="Retrieveable" value={object.retrieveable ? "Yes" : "No"} />
    </dl>
  );
}

function OverviewItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5">{value}</dd>
    </div>
  );
}