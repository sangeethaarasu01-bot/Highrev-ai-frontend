"use client";

import { useState } from "react";
import { GeneratedCodePanel } from "@/components/projects/generated-code-panel";
import { ProjectDocumentsPanel } from "@/components/projects/project-documents-panel";
import {
  Breadcrumb,
  ContinueButton,
  ErrorAlert,
  PageSkeleton,
  PanelHeader,
  ProjectGate,
  ReviewActions,
  StatusBadge,
  StatusPill,
  StringList,
  useSyncedDraft,
} from "@/components/projects/project-ui";
import { RequirementAnalysisPanel } from "@/components/projects/requirement-analysis-panel";
import { TechnicalDesignPanel } from "@/components/projects/technical-design-panel";
import {
  toStoryDraft,
  toStoryInput,
  UserStoryFields,
  validateStory,
} from "@/components/projects/user-story-fields";
import { TabPanel, Tabs } from "@/components/ui/tabs";
import { useGeneratedArtifacts } from "@/hooks/use-code-generation";
import {
  useRequirementAnalysis,
  useReviewUserStory,
  useTechnicalDesigns,
  useUpdateUserStory,
  useUserStories,
  type ReviewDecision,
} from "@/hooks/use-project-analysis";
import { useToast } from "@/hooks/use-toast";
import type { ProjectScope } from "@/lib/api/project-analysis";
import type { PublicProject, PublicUserStory } from "@/lib/api/types";
import { groupStoriesByFeature, storyFeature, storyProgress } from "@/lib/user-stories";

const TABS = [
  { value: "documents", label: "Documents" },
  { value: "requirements", label: "Requirement Analysis" },
  { value: "story", label: "Confirm User Stories" },
  { value: "design", label: "Technical Design" },
  { value: "code", label: "Generated Code" },
];

export function UserStoryDetailClient({
  projectId,
  storyId,
}: {
  projectId: string;
  storyId: string;
}) {
  return (
    <ProjectGate projectId={projectId}>
      {(scope, project) => (
        <UserStoryDetail key={storyId} scope={scope} project={project} storyId={storyId} />
      )}
    </ProjectGate>
  );
}

function UserStoryDetail({
  scope,
  project,
  storyId,
}: {
  scope: ProjectScope;
  project: PublicProject;
  storyId: string;
}) {
  const [tab, setTab] = useState("story");
  const storiesQuery = useUserStories(scope);
  const analysisQuery = useRequirementAnalysis(scope);
  const designsQuery = useTechnicalDesigns(scope);
  const artifactsQuery = useGeneratedArtifacts(scope);

  if (storiesQuery.isLoading || analysisQuery.isLoading) return <PageSkeleton />;

  const trail = [
    { href: "/projects", label: "Projects" },
    { href: `/projects/${project.id}`, label: project.projectName },
  ];
  const stories = storiesQuery.data?.stories ?? [];
  const story = stories.find((item) => item.id === storyId);

  if (!story) {
    return (
      <div className="w-full space-y-4">
        <Breadcrumb trail={trail}>
          <span className="text-sm text-zinc-700">User story</span>
        </Breadcrumb>
        <ErrorAlert error={storiesQuery.error ?? "User story not found"} />
      </div>
    );
  }

  const analysis = analysisQuery.data?.job?.result;
  const progress = storyProgress(
    story,
    designsQuery.data?.designs.find((item) => item.userStoryId === story.id),
    (artifactsQuery.data?.artifacts ?? []).filter((item) => item.userStoryId === story.id),
  );

  return (
    <div className="w-full space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <Breadcrumb trail={trail}>
          <h1 className="min-w-0 text-xl font-medium text-zinc-900">{story.title}</h1>
        </Breadcrumb>
        <div className="flex items-center gap-2">
          <span className="text-xs text-zinc-500">{story.storyId}</span>
          <StatusPill tone={progress.tone}>{progress.label}</StatusPill>
        </div>
      </header>

      <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm sm:p-6">
        <Tabs value={tab} onValueChange={setTab} items={TABS} />
        <TabPanel>
          {tab === "documents" ? (
            <ProjectDocumentsPanel
              scope={scope}
              project={project}
              onContinue={() => setTab("requirements")}
            />
          ) : null}
          {tab === "requirements" ? (
            <div className="space-y-4">
              <RequirementAnalysisPanel scope={scope} related={story.relatedRequirements} />
              <ContinueButton onClick={() => setTab("story")}>
                Continue to user story
              </ContinueButton>
            </div>
          ) : null}
          {/* Kept mounted so unsaved edits survive switching tabs. */}
          <div hidden={tab !== "story"}>
            <ConfirmStoryPanel
              scope={scope}
              story={story}
              feature={storyFeature(story, analysis)}
              features={groupStoriesByFeature(stories, analysis).map((group) => group.feature)}
              onContinue={() => setTab("design")}
            />
          </div>
          {tab === "design" ? (
            <TechnicalDesignPanel scope={scope} story={story} onContinue={() => setTab("code")} />
          ) : null}
          {tab === "code" ? <GeneratedCodePanel scope={scope} story={story} /> : null}
        </TabPanel>
      </div>
    </div>
  );
}

function ConfirmStoryPanel({
  scope,
  story,
  feature,
  features,
  onContinue,
}: {
  scope: ProjectScope;
  story: PublicUserStory;
  feature: string;
  features: string[];
  onContinue: () => void;
}) {
  const { showToast } = useToast();
  const update = useUpdateUserStory(scope);
  const review = useReviewUserStory(scope);
  const initial = toStoryDraft(story, feature);
  const [draft, setDraft] = useSyncedDraft(initial, `${story.editedAt ?? ""}:${feature}`);
  const [validation, setValidation] = useState<string | null>(null);
  const dirty = JSON.stringify(toStoryInput(draft)) !== JSON.stringify(toStoryInput(initial));

  async function save() {
    const input = toStoryInput(draft);
    const problem = validateStory(input);
    setValidation(problem);
    if (problem) return false;
    review.reset();
    try {
      await update.mutateAsync({ storyId: story.id, input });
      return true;
    } catch {
      return false;
    }
  }

  async function decide(decision: ReviewDecision) {
    update.reset();
    try {
      await review.mutateAsync({ storyId: story.id, decision });
      showToast({
        title: decision === "approve" ? "User story approved" : "User story rejected",
        variant: "success",
      });
    } catch {
      // Shown below from mutation state.
    }
  }

  return (
    <div className="space-y-5">
      <PanelHeader
        title="Confirm user story"
        description="User stories stay in review until you approve them."
      >
        <StatusBadge status={story.status} />
      </PanelHeader>

      {story.reviewNote ? (
        <p className="text-sm text-zinc-600">Review note: {story.reviewNote}</p>
      ) : null}

      <UserStoryFields draft={draft} onChange={setDraft} features={features} />

      <StringList title="Related requirements" items={story.relatedRequirements} hideEmpty />
      <StringList title="Dependencies" items={story.dependencies} hideEmpty />
      <StringList title="Salesforce components" items={story.salesforceComponents} hideEmpty />
      <StringList title="Assumptions" items={story.assumptions} hideEmpty />

      <ErrorAlert error={validation ?? update.error ?? review.error} />

      <ReviewActions
        status={story.status}
        dirty={dirty}
        pending={update.isPending || review.isPending}
        onSave={async () => {
          if (await save()) showToast({ title: "Changes saved", variant: "success" });
        }}
        onApprove={async () => {
          if (!dirty || (await save())) await decide("approve");
        }}
        onReject={() => void decide("reject")}
      />

      {story.status === "approved" ? (
        <ContinueButton onClick={onContinue}>Continue to technical design</ContinueButton>
      ) : null}
    </div>
  );
}
