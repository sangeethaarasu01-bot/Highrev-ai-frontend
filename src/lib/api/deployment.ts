import { apiGet, apiPatch, apiPost } from "@/lib/api/api-response";
import type { StoryRef } from "@/lib/api/story-workspace";

export type DeploymentMode = "validate" | "deploy";

export type DeploymentProblem = {
  component: string;
  message: string;
  artifactId?: string;
  line?: number;
};

export type DeploymentRun = {
  id: string;
  mode: DeploymentMode;
  status: "running" | "succeeded" | "failed";
  phase: "checking" | "validating" | "deploying";
  fingerprint: string;
  connectionId: string;
  orgName: string;
  environment: "production" | "sandbox";
  author?: string;
  componentCount: number;
  validationId?: string;
  deployId?: string;
  progress?: { componentsDone: number; componentsTotal: number; testsDone: number; testsTotal: number };
  problems: DeploymentProblem[];
  errorMessage?: string;
  startedAt: string;
  finishedAt?: string;
};

export type Deployment = {
  manifest: {
    path: string;
    xml: string;
    apiVersion: string;
    fingerprint: string;
    components: Array<{ type: string; member: string; modifies: boolean }>;
    tests: string[];
  };
  org: {
    id: string;
    name: string;
    username: string;
    environment: "production" | "sandbox";
    developerEdition: boolean;
  } | null;
  latest: DeploymentRun | null;
  history: DeploymentRun[];
  document: { content: string; generatedAt: string; stale: boolean } | null;
};

type Result = { deployment: Deployment };
const path = ({ scope, storyId }: StoryRef) =>
  `/projects/${scope.projectId}/user-stories/${storyId}/deployment`;
const params = ({ scope }: StoryRef) => ({ workspaceId: scope.workspaceId });

export const getDeployment = (ref: StoryRef) => apiGet<Result>(path(ref), params(ref));
export const startDeployment = (
  ref: StoryRef,
  input: { mode: DeploymentMode; connectionId: string; fingerprint: string },
) => apiPost<Result>(path(ref), input, params(ref));
export const setFileIncluded = (ref: StoryRef, artifactId: string, included: boolean) =>
  apiPatch<Result>(`${path(ref)}/files/${artifactId}`, { included }, params(ref));
