import { apiGet, apiPost } from "@/lib/api/api-response";
import type {
  AnalysisCategory,
  AnalysisSeverity,
  PublicOrganizationAnalysisFinding,
  PublicOrganizationAnalysisJob,
} from "@/lib/api/types";

export function startOrganizationAnalysis(input: {
  workspaceId: string;
  salesforceConnectionId: string;
}): Promise<{ job: PublicOrganizationAnalysisJob }> {
  return apiPost<{ job: PublicOrganizationAnalysisJob }>(
    "/organization-analysis/start",
    input,
    { workspaceId: input.workspaceId },
  );
}

export function listOrganizationAnalysisJobs(input: {
  workspaceId: string;
  salesforceConnectionId?: string;
  page?: number;
  limit?: number;
}): Promise<{
  jobs: PublicOrganizationAnalysisJob[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}> {
  return apiGet("/organization-analysis/jobs", {
    workspaceId: input.workspaceId,
    salesforceConnectionId: input.salesforceConnectionId,
    page: input.page ?? 1,
    limit: input.limit ?? 20,
  });
}

export function getOrganizationAnalysisJob(input: {
  workspaceId: string;
  jobId: string;
}): Promise<{ job: PublicOrganizationAnalysisJob }> {
  return apiGet(`/organization-analysis/jobs/${input.jobId}`, {
    workspaceId: input.workspaceId,
  });
}

export function listOrganizationAnalysisFindings(input: {
  workspaceId: string;
  jobId: string;
  severity?: AnalysisSeverity;
  category?: AnalysisCategory;
  search?: string;
  page?: number;
  limit?: number;
}): Promise<{
  job: PublicOrganizationAnalysisJob;
  findings: PublicOrganizationAnalysisFinding[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}> {
  return apiGet(`/organization-analysis/jobs/${input.jobId}/findings`, {
    workspaceId: input.workspaceId,
    severity: input.severity,
    category: input.category,
    search: input.search,
    page: input.page ?? 1,
    limit: input.limit ?? 25,
  });
}

export function getOrganizationAnalysisFinding(input: {
  workspaceId: string;
  findingId: string;
}): Promise<{ finding: PublicOrganizationAnalysisFinding }> {
  return apiGet(`/organization-analysis/findings/${input.findingId}`, {
    workspaceId: input.workspaceId,
  });
}