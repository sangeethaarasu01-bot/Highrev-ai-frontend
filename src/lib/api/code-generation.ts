import { apiGet, apiGetBlob, apiPatch, apiPost } from "@/lib/api/api-response";
import type { ProjectScope } from "@/lib/api/project-analysis";
import type {
  PublicCodeGenerationJob,
  PublicGeneratedArtifact,
  PublicGeneratedArtifactVersion,
} from "@/lib/api/types";

function base(scope: ProjectScope) {
  return `/projects/${scope.projectId}/code-generation`;
}

export function startCodeGeneration(scope: ProjectScope, designId: string, force: boolean) {
  return apiPost<{ job: PublicCodeGenerationJob }>(
    `${base(scope)}/${force ? "regenerate" : "generate"}`,
    { designIds: [designId] },
    { workspaceId: scope.workspaceId },
  );
}

export function getCodeGeneration(scope: ProjectScope, designId: string) {
  return apiGet<{ job: PublicCodeGenerationJob | null }>(`${base(scope)}/generate`, {
    workspaceId: scope.workspaceId,
    designId,
  });
}

export function listGeneratedArtifacts(scope: ProjectScope) {
  return apiGet<{ artifacts: PublicGeneratedArtifact[] }>(`${base(scope)}/artifacts`, {
    workspaceId: scope.workspaceId,
  });
}

export function getGeneratedArtifact(scope: ProjectScope, artifactId: string) {
  return apiGet<{
    artifact: PublicGeneratedArtifact;
    versions: PublicGeneratedArtifactVersion[];
  }>(`${base(scope)}/artifacts/${artifactId}`, { workspaceId: scope.workspaceId });
}

export function updateGeneratedArtifact(scope: ProjectScope, artifactId: string, content: string) {
  return apiPatch<{ artifact: PublicGeneratedArtifact }>(
    `${base(scope)}/artifacts/${artifactId}`,
    { content },
    { workspaceId: scope.workspaceId },
  );
}

export function reviewGeneratedArtifact(
  scope: ProjectScope,
  artifactId: string,
  decision: "approve" | "reject",
) {
  return apiPost<{ artifact: PublicGeneratedArtifact }>(
    `${base(scope)}/artifacts/${artifactId}/${decision}`,
    {},
    { workspaceId: scope.workspaceId },
  );
}

export async function downloadGeneratedZip(
  scope: ProjectScope,
  story?: { designId: string; storyId: string },
): Promise<void> {
  const blob = await apiGetBlob(`${base(scope)}/download`, {
    workspaceId: scope.workspaceId,
    designId: story?.designId,
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `highrev-${scope.projectId.slice(-8)}${story ? `-${story.storyId}` : ""}-salesforce.zip`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
