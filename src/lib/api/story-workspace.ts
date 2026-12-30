import { apiDelete, apiGet, apiPatch, apiPost } from "@/lib/api/api-response";
import type { ProjectScope } from "@/lib/api/project-analysis";
import type { PublicUserStory } from "@/lib/api/types";

export type WorkspaceSection = "design" | "code" | "records" | "tests";
export type TestStatus = "not_run" | "passed" | "failed";

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  author?: string;
  applied?: boolean;
  createdAt: string;
};

export type WorkspaceTask = {
  id: string;
  kind: "chat" | "generate" | "run";
  status: "processing" | "completed" | "failed";
  targetIds?: string[];
  errorMessage?: string;
  startedAt: string;
};

export type DataRecordSet = {
  id: string;
  objectApiName: string;
  purpose: string;
  fields: string[];
  rows: string[][];
};

export type TestScenario = {
  id: string;
  title: string;
  category: "ui" | "api";
  criteria: string;
  status: TestStatus;
  summary?: string;
  lastRunAt?: string;
  steps: Array<{ title: string; description: string; status: TestStatus; detail?: string }>;
};

export type StoryWorkspace = {
  tasks: Partial<Record<WorkspaceSection, WorkspaceTask>>;
  chats: Record<WorkspaceSection, ChatMessage[]>;
  records: DataRecordSet[];
  recordsNote?: string;
  tests: TestScenario[];
  designReviewer?: string;
  org?: { name: string; environment: "production" | "sandbox" };
};

export type StoryRef = { scope: ProjectScope; storyId: string };
type Result = { workspace: StoryWorkspace };

const storyPath = ({ scope, storyId }: StoryRef) =>
  `/projects/${scope.projectId}/user-stories/${storyId}`;
const params = ({ scope }: StoryRef) => ({ workspaceId: scope.workspaceId });
const post = (ref: StoryRef, path: string, body: unknown = {}) =>
  apiPost<Result>(`${storyPath(ref)}/workspace${path}`, body, params(ref));

export const getStoryWorkspace = (ref: StoryRef) =>
  apiGet<Result>(`${storyPath(ref)}/workspace`, params(ref));
export const generateRecords = (ref: StoryRef) => post(ref, "/records/generate");
export const saveRecords = (ref: StoryRef, records: DataRecordSet[]) =>
  apiPatch<Result>(`${storyPath(ref)}/workspace/records`, { records }, params(ref));
export const generateTests = (ref: StoryRef) => post(ref, "/tests/generate");
export const runTests = (ref: StoryRef, scenarioIds: string[] = []) =>
  post(ref, "/tests/run", { scenarioIds });
export const deleteTest = (ref: StoryRef, scenarioId: string) =>
  apiDelete<Result>(`${storyPath(ref)}/workspace/tests/${scenarioId}`, params(ref));
export const sendChatMessage = (
  ref: StoryRef,
  input: { section: WorkspaceSection; message: string; artifactId?: string },
) => post(ref, "/chat", input);
export const clearChat = (ref: StoryRef, section: WorkspaceSection) =>
  apiDelete<Result>(`${storyPath(ref)}/workspace/chat/${section}`, params(ref));
export const generateCodeDocument = (ref: StoryRef) => post(ref, "/document/generate");
export const setStoryCompleted = (ref: StoryRef, completed: boolean) =>
  apiPost<{ story: PublicUserStory }>(`${storyPath(ref)}/completion`, { completed }, params(ref));
