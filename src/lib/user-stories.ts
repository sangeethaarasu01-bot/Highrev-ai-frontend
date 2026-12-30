import type {
  PublicGeneratedArtifact,
  PublicTechnicalDesign,
  PublicUserStory,
  RequirementAnalysisResult,
  RequirementItem,
} from "@/lib/api/types";

export type StatusTone = "success" | "warning" | "destructive" | "info" | "muted";

export type StoryProgress = { label: string; tone: StatusTone };

const DEFAULT_FEATURE = "General";

export function splitLines(value: string) {
  return value
    .split("\n")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function statusTone(status: string): StatusTone {
  if (status === "completed" || status === "approved") return "success";
  if (status === "failed" || status === "rejected") return "destructive";
  if (["completed_with_errors", "processing", "pending", "draft"].includes(status)) {
    return "warning";
  }
  return "muted";
}

export function statusLabel(status: string) {
  if (status === "draft") return "Needs review";
  const text = status.replaceAll("_", " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function storyProgress(
  story: PublicUserStory,
  design: PublicTechnicalDesign | undefined,
  artifacts: PublicGeneratedArtifact[],
): StoryProgress {
  if (story.status === "rejected") return { label: "Rejected", tone: "destructive" };
  if (story.completedAt) return { label: "Completed", tone: "success" };
  if (story.status === "draft") return { label: "Needs review", tone: "warning" };
  if (!design) return { label: "Approved", tone: "info" };
  if (design.status === "rejected") return { label: "Design rejected", tone: "destructive" };
  if (design.status === "draft") return { label: "Design review", tone: "warning" };
  if (artifacts.length === 0) return { label: "Design approved", tone: "info" };
  if (artifacts.every((item) => item.status === "approved")) {
    return { label: "Code approved", tone: "info" };
  }
  return { label: "Code review", tone: "warning" };
}

function allRequirements(result: RequirementAnalysisResult | undefined): RequirementItem[] {
  if (!result) return [];
  return [
    ...(result.businessRequirements ?? []),
    ...(result.functionalRequirements ?? []),
    ...(result.nonFunctionalRequirements ?? []),
    ...(result.businessRules ?? []),
    ...(result.integrations ?? []),
    ...(result.technicalConstraints ?? []),
  ];
}

/** Uses the stored feature, falling back to the story's main related requirement. */
export function storyFeature(
  story: PublicUserStory,
  result: RequirementAnalysisResult | undefined,
) {
  if (story.feature) return story.feature;
  const related = new Set(story.relatedRequirements);
  const match = allRequirements(result).find((item) => related.has(item.id));
  return match?.title.slice(0, 200).trim() || DEFAULT_FEATURE;
}

export function groupStoriesByFeature(
  stories: PublicUserStory[],
  result: RequirementAnalysisResult | undefined,
) {
  const groups = new Map<string, { feature: string; stories: PublicUserStory[] }>();
  for (const story of stories) {
    const feature = storyFeature(story, result);
    const key = feature.toLowerCase();
    const group = groups.get(key) ?? { feature, stories: [] };
    group.stories.push(story);
    groups.set(key, group);
  }
  return [...groups.values()];
}

export function ownerInitial(fullName: string) {
  return fullName.trim().charAt(0).toUpperCase() || "?";
}
