import { apiDelete, apiGet, apiPatch, apiPost } from "@/lib/api/api-response";
import type {
  PublicDocumentExtraction,
  PublicRequirementAnalysisJob,
  PublicStoryGenerationJob,
  PublicTechnicalDesign,
  PublicTechnicalDesignJob,
  PublicUserStory,
  UserStoryPriority,
  ProjectJobStatus,
} from "@/lib/api/types";

export type ProjectScope = {
  workspaceId: string;
  projectId: string;
};

export type DocumentProcessingResult = {
  status: ProjectJobStatus;
  documents: PublicDocumentExtraction[];
};

export type UserStoryInput = {
  feature: string;
  title: string;
  description: string;
  userRole: string;
  statement: string;
  acceptanceCriteria: string[];
  priority: UserStoryPriority;
};

export type TechnicalDesignInput = {
  implementationSummary: string;
  whatNeedsToBeImplemented: string;
  dependencies: string[];
  executionSequence: string[];
  technicalConsiderations: string[];
  securityConsiderations: string[];
  governorLimitConsiderations: string[];
  potentialRisks: string[];
  assumptions: string[];
};

function get<T>(scope: ProjectScope, path: string, params?: Record<string, string | undefined>) {
  return apiGet<T>(`/projects/${scope.projectId}${path}`, {
    workspaceId: scope.workspaceId,
    ...params,
  });
}

function post<T>(scope: ProjectScope, path: string, body: unknown = {}) {
  return apiPost<T>(`/projects/${scope.projectId}${path}`, body, {
    workspaceId: scope.workspaceId,
  });
}

function patch<T>(scope: ProjectScope, path: string, body: unknown) {
  return apiPatch<T>(`/projects/${scope.projectId}${path}`, body, {
    workspaceId: scope.workspaceId,
  });
}

export function startDocumentProcessing(scope: ProjectScope) {
  return post<DocumentProcessingResult>(scope, "/documents/process");
}

export function getDocumentProcessing(scope: ProjectScope) {
  return get<DocumentProcessingResult>(scope, "/documents/process");
}

export function startRequirementAnalysis(scope: ProjectScope) {
  return post<{ job: PublicRequirementAnalysisJob }>(scope, "/requirement-analysis");
}

export function getRequirementAnalysis(scope: ProjectScope) {
  return get<{ job: PublicRequirementAnalysisJob | null }>(scope, "/requirement-analysis");
}

export function generateUserStories(scope: ProjectScope, force = false) {
  return post<{ job: PublicStoryGenerationJob }>(scope, "/user-stories/generate", { force });
}

export function getStoryGeneration(scope: ProjectScope) {
  return get<{ job: PublicStoryGenerationJob | null }>(scope, "/user-stories/generate");
}

export function listUserStories(scope: ProjectScope) {
  return get<{ stories: PublicUserStory[] }>(scope, "/user-stories");
}

export function createUserStory(scope: ProjectScope, input: UserStoryInput) {
  return post<{ story: PublicUserStory }>(scope, "/user-stories", input);
}

export function updateUserStory(scope: ProjectScope, storyId: string, input: UserStoryInput) {
  return patch<{ story: PublicUserStory }>(scope, `/user-stories/${storyId}`, input);
}

export function deleteUserStory(scope: ProjectScope, storyId: string) {
  return apiDelete<Record<string, never>>(
    `/projects/${scope.projectId}/user-stories/${storyId}`,
    { workspaceId: scope.workspaceId },
  );
}

export function reviewUserStory(
  scope: ProjectScope,
  storyId: string,
  decision: "approve" | "reject",
) {
  return post<{ story: PublicUserStory }>(scope, `/user-stories/${storyId}/${decision}`);
}

export function startTechnicalDesignGeneration(scope: ProjectScope, storyId: string) {
  return post<{ job: PublicTechnicalDesignJob }>(scope, "/technical-designs/generate", {
    storyIds: [storyId],
  });
}

export function getTechnicalDesignGeneration(scope: ProjectScope, storyId: string) {
  return get<{ job: PublicTechnicalDesignJob | null }>(scope, "/technical-designs/generate", {
    storyId,
  });
}

export function listTechnicalDesigns(scope: ProjectScope) {
  return get<{ designs: PublicTechnicalDesign[] }>(scope, "/technical-designs");
}

export function updateTechnicalDesign(
  scope: ProjectScope,
  designId: string,
  input: TechnicalDesignInput,
) {
  return patch<{ design: PublicTechnicalDesign }>(scope, `/technical-designs/${designId}`, input);
}

export function regenerateTechnicalDesign(scope: ProjectScope, designId: string) {
  return post<{ job: PublicTechnicalDesignJob }>(
    scope,
    `/technical-designs/${designId}/regenerate`,
  );
}

export function reviewTechnicalDesign(
  scope: ProjectScope,
  designId: string,
  decision: "approve" | "reject" | "reopen",
) {
  return post<{ design: PublicTechnicalDesign }>(
    scope,
    `/technical-designs/${designId}/${decision}`,
  );
}
