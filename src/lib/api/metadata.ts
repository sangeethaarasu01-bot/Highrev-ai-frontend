import { apiGet, apiPost } from "@/lib/api/api-response";
import type {
  Paginated,
  PublicApexClassMetadata,
  PublicApexTriggerMetadata,
  PublicExtractionJob,
  PublicFieldMetadata,
  PublicFlowMetadata,
  PublicLwcBundleMetadata,
  PublicLwcResourceMetadata,
  PublicObjectMetadata,
  PublicPageLayoutMetadata,
  PublicPermissionSetMetadata,
  PublicObjectPermissionMetadata,
  PublicFieldPermissionMetadata,
  PublicSystemPermissionMetadata,
  PublicComponentAccessMetadata,
  PublicProfileMetadata,
  PublicRecordTypeMetadata,
  PublicRelationshipMetadata,
  PublicSnapshot,
  PublicValidationRuleMetadata,
  RelationshipType,
} from "@/lib/api/types";

export type ExtractBody = {
  workspaceId: string;
  salesforceConnectionId: string;
  retryFailedJobId?: string;
};

export function startObjectMetadataExtract(
  body: ExtractBody,
): Promise<{ job: PublicExtractionJob }> {
  return apiPost<{ job: PublicExtractionJob }>(
    "/salesforce/metadata/extract",
    body,
    { workspaceId: body.workspaceId },
  );
}

export function startApexMetadataExtract(
  body: ExtractBody,
): Promise<{ job: PublicExtractionJob }> {
  return apiPost<{ job: PublicExtractionJob }>(
    "/salesforce/metadata/apex/extract",
    body,
    { workspaceId: body.workspaceId },
  );
}

export function startFlowMetadataExtract(
  body: ExtractBody,
): Promise<{ job: PublicExtractionJob }> {
  return apiPost<{ job: PublicExtractionJob }>(
    "/salesforce/metadata/flows/extract",
    body,
    { workspaceId: body.workspaceId },
  );
}

export function startLwcMetadataExtract(
  body: ExtractBody,
): Promise<{ job: PublicExtractionJob }> {
  return apiPost<{ job: PublicExtractionJob }>(
    "/salesforce/metadata/lwc/extract",
    body,
    { workspaceId: body.workspaceId },
  );
}

export function startSecurityMetadataExtract(
  body: ExtractBody,
): Promise<{ job: PublicExtractionJob }> {
  return apiPost<{ job: PublicExtractionJob }>(
    "/salesforce/metadata/security/extract",
    body,
    { workspaceId: body.workspaceId },
  );
}

export function fetchMetadataJobs(
  workspaceId: string,
  options?: { salesforceConnectionId?: string; page?: number; limit?: number },
): Promise<Paginated<"jobs", PublicExtractionJob>> {
  return apiGet<Paginated<"jobs", PublicExtractionJob>>(
    "/salesforce/metadata/jobs",
    {
      workspaceId,
      salesforceConnectionId: options?.salesforceConnectionId,
      page: options?.page ?? 1,
      limit: options?.limit ?? 20,
    },
  );
}

export function fetchMetadataJob(
  workspaceId: string,
  jobId: string,
): Promise<{ job: PublicExtractionJob }> {
  return apiGet<{ job: PublicExtractionJob }>(
    `/salesforce/metadata/jobs/${jobId}`,
    { workspaceId },
  );
}

export function fetchMetadataSnapshots(
  workspaceId: string,
  options?: { salesforceConnectionId?: string; page?: number; limit?: number },
): Promise<Paginated<"snapshots", PublicSnapshot>> {
  return apiGet<Paginated<"snapshots", PublicSnapshot>>(
    "/salesforce/metadata/snapshots",
    {
      workspaceId,
      salesforceConnectionId: options?.salesforceConnectionId,
      page: options?.page ?? 1,
      limit: options?.limit ?? 50,
    },
  );
}

export type ListObjectsQuery = {
  workspaceId: string;
  snapshotId?: string;
  salesforceConnectionId?: string;
  custom?: boolean;
  apiName?: string;
  search?: string;
  page?: number;
  limit?: number;
};

export function fetchMetadataObjects(
  query: ListObjectsQuery,
): Promise<Paginated<"objects", PublicObjectMetadata>> {
  return apiGet<Paginated<"objects", PublicObjectMetadata>>(
    "/salesforce/metadata/objects",
    {
      workspaceId: query.workspaceId,
      snapshotId: query.snapshotId,
      salesforceConnectionId: query.salesforceConnectionId,
      custom: query.custom,
      apiName: query.apiName,
      search: query.search,
      page: query.page ?? 1,
      limit: query.limit ?? 25,
    },
  );
}

export function fetchMetadataObject(
  workspaceId: string,
  objectId: string,
): Promise<{ object: PublicObjectMetadata }> {
  return apiGet<{ object: PublicObjectMetadata }>(
    `/salesforce/metadata/objects/${objectId}`,
    { workspaceId },
  );
}

export type ListObjectFieldsResult = {
  object: PublicObjectMetadata;
  fields: PublicFieldMetadata[];
  pagination: Paginated<"fields", PublicFieldMetadata>["pagination"];
};

export function fetchMetadataObjectFields(
  workspaceId: string,
  objectId: string,
  options?: { page?: number; limit?: number; search?: string; dataType?: string },
): Promise<ListObjectFieldsResult> {
  return apiGet<ListObjectFieldsResult>(
    `/salesforce/metadata/objects/${objectId}/fields`,
    {
      workspaceId,
      page: options?.page ?? 1,
      limit: options?.limit ?? 25,
      search: options?.search,
      dataType: options?.dataType,
    },
  );
}

export type ListRelationshipsQuery = {
  workspaceId: string;
  snapshotId?: string;
  salesforceConnectionId?: string;
  relationshipType?: RelationshipType;
  sourceObject?: string;
  page?: number;
  limit?: number;
};

export function fetchMetadataRelationships(
  query: ListRelationshipsQuery,
): Promise<Paginated<"relationships", PublicRelationshipMetadata>> {
  return apiGet<Paginated<"relationships", PublicRelationshipMetadata>>(
    "/salesforce/metadata/relationships",
    {
      workspaceId: query.workspaceId,
      snapshotId: query.snapshotId,
      salesforceConnectionId: query.salesforceConnectionId,
      relationshipType: query.relationshipType,
      sourceObject: query.sourceObject,
      page: query.page ?? 1,
      limit: query.limit ?? 25,
    },
  );
}

export type ListObjectArtifactsQuery = {
  workspaceId: string;
  snapshotId?: string;
  salesforceConnectionId?: string;
  objectApiName?: string;
  apiName?: string;
  page?: number;
  limit?: number;
};

export function fetchValidationRules(
  query: ListObjectArtifactsQuery,
): Promise<Paginated<"validationRules", PublicValidationRuleMetadata>> {
  return apiGet<Paginated<"validationRules", PublicValidationRuleMetadata>>(
    "/salesforce/metadata/validation-rules",
    {
      workspaceId: query.workspaceId,
      snapshotId: query.snapshotId,
      salesforceConnectionId: query.salesforceConnectionId,
      objectApiName: query.objectApiName,
      apiName: query.apiName,
      page: query.page ?? 1,
      limit: query.limit ?? 25,
    },
  );
}

export function fetchRecordTypes(
  query: ListObjectArtifactsQuery,
): Promise<Paginated<"recordTypes", PublicRecordTypeMetadata>> {
  return apiGet<Paginated<"recordTypes", PublicRecordTypeMetadata>>(
    "/salesforce/metadata/record-types",
    {
      workspaceId: query.workspaceId,
      snapshotId: query.snapshotId,
      salesforceConnectionId: query.salesforceConnectionId,
      objectApiName: query.objectApiName,
      apiName: query.apiName,
      page: query.page ?? 1,
      limit: query.limit ?? 25,
    },
  );
}

export function fetchPageLayouts(
  query: ListObjectArtifactsQuery,
): Promise<Paginated<"pageLayouts", PublicPageLayoutMetadata>> {
  return apiGet<Paginated<"pageLayouts", PublicPageLayoutMetadata>>(
    "/salesforce/metadata/page-layouts",
    {
      workspaceId: query.workspaceId,
      snapshotId: query.snapshotId,
      salesforceConnectionId: query.salesforceConnectionId,
      objectApiName: query.objectApiName,
      apiName: query.apiName,
      page: query.page ?? 1,
      limit: query.limit ?? 25,
    },
  );
}

export type MetadataListQuery = {
  workspaceId: string;
  snapshotId?: string;
  salesforceConnectionId?: string;
  apiName?: string;
  page?: number;
  limit?: number;
};

export function fetchApexClasses(
  query: MetadataListQuery,
): Promise<Paginated<"classes", PublicApexClassMetadata>> {
  return apiGet<Paginated<"classes", PublicApexClassMetadata>>(
    "/salesforce/metadata/apex/classes",
    {
      workspaceId: query.workspaceId,
      snapshotId: query.snapshotId,
      salesforceConnectionId: query.salesforceConnectionId,
      name: query.apiName,
      page: query.page ?? 1,
      limit: query.limit ?? 25,
    },
  );
}

export function fetchApexTriggers(
  query: MetadataListQuery,
): Promise<Paginated<"triggers", PublicApexTriggerMetadata>> {
  return apiGet<Paginated<"triggers", PublicApexTriggerMetadata>>(
    "/salesforce/metadata/apex/triggers",
    {
      workspaceId: query.workspaceId,
      snapshotId: query.snapshotId,
      salesforceConnectionId: query.salesforceConnectionId,
      name: query.apiName,
      page: query.page ?? 1,
      limit: query.limit ?? 25,
    },
  );
}

export function fetchApexClassSource(
  workspaceId: string,
  classId: string,
): Promise<{
  name: string;
  sourceCode: string;
  sourceCodeLength?: number;
}> {
  return apiGet(`/salesforce/metadata/apex/classes/${classId}/source`, {
    workspaceId,
  });
}

export function fetchFlows(
  query: MetadataListQuery,
): Promise<Paginated<"flows", PublicFlowMetadata>> {
  return apiGet<Paginated<"flows", PublicFlowMetadata>>(
    "/salesforce/metadata/flows",
    {
      workspaceId: query.workspaceId,
      snapshotId: query.snapshotId,
      salesforceConnectionId: query.salesforceConnectionId,
      name: query.apiName,
      page: query.page ?? 1,
      limit: query.limit ?? 25,
    },
  );
}

export function fetchFlowSource(
  workspaceId: string,
  flowId: string,
): Promise<{
  source: {
    metadataXml?: string;
    sourceCode?: string;
    flowApiName?: string;
  };
}> {
  return apiGet(`/salesforce/metadata/flows/${flowId}/source`, { workspaceId });
}

export function fetchLwcBundles(
  query: MetadataListQuery,
): Promise<Paginated<"bundles", PublicLwcBundleMetadata>> {
  return apiGet<Paginated<"bundles", PublicLwcBundleMetadata>>(
    "/salesforce/metadata/lwc/bundles",
    {
      workspaceId: query.workspaceId,
      snapshotId: query.snapshotId,
      salesforceConnectionId: query.salesforceConnectionId,
      page: query.page ?? 1,
      limit: query.limit ?? 25,
    },
  );
}

export function fetchLwcResources(
  query: MetadataListQuery & { bundleSalesforceId?: string },
): Promise<Paginated<"resources", PublicLwcResourceMetadata>> {
  return apiGet<Paginated<"resources", PublicLwcResourceMetadata>>(
    "/salesforce/metadata/lwc/resources",
    {
      workspaceId: query.workspaceId,
      snapshotId: query.snapshotId,
      salesforceConnectionId: query.salesforceConnectionId,
      bundleSalesforceId: query.bundleSalesforceId,
      page: query.page ?? 1,
      limit: query.limit ?? 25,
    },
  );
}

export function fetchSecurityProfiles(
  query: MetadataListQuery,
): Promise<Paginated<"profiles", PublicProfileMetadata>> {
  return apiGet<Paginated<"profiles", PublicProfileMetadata>>(
    "/salesforce/metadata/security/profiles",
    {
      workspaceId: query.workspaceId,
      snapshotId: query.snapshotId,
      salesforceConnectionId: query.salesforceConnectionId,
      name: query.apiName,
      page: query.page ?? 1,
      limit: query.limit ?? 25,
    },
  );
}

export function fetchSecurityPermissionSets(
  query: MetadataListQuery,
): Promise<Paginated<"permissionSets", PublicPermissionSetMetadata>> {
  return apiGet<Paginated<"permissionSets", PublicPermissionSetMetadata>>(
    "/salesforce/metadata/security/permission-sets",
    {
      workspaceId: query.workspaceId,
      snapshotId: query.snapshotId,
      salesforceConnectionId: query.salesforceConnectionId,
      name: query.apiName,
      page: query.page ?? 1,
      limit: query.limit ?? 25,
    },
  );
}

export type SecurityGrantedQuery = MetadataListQuery & {
  parentKind?: "profile" | "permission_set";
  objectApiName?: string;
  permissionApiName?: string;
  componentType?: "apex_class" | "visualforce_page" | "lightning_component" | "other";
};

export function fetchSecurityObjectPermissions(
  query: SecurityGrantedQuery,
): Promise<Paginated<"objectPermissions", PublicObjectPermissionMetadata>> {
  return apiGet<Paginated<"objectPermissions", PublicObjectPermissionMetadata>>(
    "/salesforce/metadata/security/object-permissions",
    {
      workspaceId: query.workspaceId,
      snapshotId: query.snapshotId,
      salesforceConnectionId: query.salesforceConnectionId,
      parentKind: query.parentKind,
      objectApiName: query.objectApiName,
      page: query.page ?? 1,
      limit: query.limit ?? 25,
    },
  );
}

export function fetchSecurityFieldPermissions(
  query: SecurityGrantedQuery,
): Promise<Paginated<"fieldPermissions", PublicFieldPermissionMetadata>> {
  return apiGet<Paginated<"fieldPermissions", PublicFieldPermissionMetadata>>(
    "/salesforce/metadata/security/field-permissions",
    {
      workspaceId: query.workspaceId,
      snapshotId: query.snapshotId,
      salesforceConnectionId: query.salesforceConnectionId,
      parentKind: query.parentKind,
      objectApiName: query.objectApiName,
      page: query.page ?? 1,
      limit: query.limit ?? 25,
    },
  );
}

export function fetchSecuritySystemPermissions(
  query: SecurityGrantedQuery,
): Promise<Paginated<"systemPermissions", PublicSystemPermissionMetadata>> {
  return apiGet<Paginated<"systemPermissions", PublicSystemPermissionMetadata>>(
    "/salesforce/metadata/security/system-permissions",
    {
      workspaceId: query.workspaceId,
      snapshotId: query.snapshotId,
      salesforceConnectionId: query.salesforceConnectionId,
      parentKind: query.parentKind,
      permissionApiName: query.permissionApiName,
      page: query.page ?? 1,
      limit: query.limit ?? 25,
    },
  );
}

export function fetchSecurityComponentAccess(
  query: SecurityGrantedQuery,
): Promise<Paginated<"componentAccess", PublicComponentAccessMetadata>> {
  return apiGet<Paginated<"componentAccess", PublicComponentAccessMetadata>>(
    "/salesforce/metadata/security/component-access",
    {
      workspaceId: query.workspaceId,
      snapshotId: query.snapshotId,
      salesforceConnectionId: query.salesforceConnectionId,
      parentKind: query.parentKind,
      componentType: query.componentType,
      page: query.page ?? 1,
      limit: query.limit ?? 25,
    },
  );
}