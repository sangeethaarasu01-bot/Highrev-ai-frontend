import { apiGet, apiPost } from "@/lib/api/api-response";
import type {
  Paginated,
  PublicExtractionJob,
  PublicFieldMetadata,
  PublicObjectMetadata,
  PublicRelationshipMetadata,
  PublicSnapshot,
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
  options?: { page?: number; limit?: number },
): Promise<ListObjectFieldsResult> {
  return apiGet<ListObjectFieldsResult>(
    `/salesforce/metadata/objects/${objectId}/fields`,
    {
      workspaceId,
      page: options?.page ?? 1,
      limit: options?.limit ?? 25,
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