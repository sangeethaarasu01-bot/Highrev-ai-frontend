"use client";

import { Fragment, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { cn } from "cn";
import { Check, ChevronLeft, ChevronRight, Link2, Loader2 } from "lucide-react";
import { ErrorAlert, PageSkeleton, primaryButton, ProjectGate } from "@/components/projects/project-ui";
import { AssistantPanel, type Todo } from "@/components/projects/story-workspace/assistant-panel";
import { AutomatedTestingTab } from "@/components/projects/story-workspace/automated-testing-tab";
import { DataRecordsTab } from "@/components/projects/story-workspace/data-records-tab";
import {
  DeployDialog,
  DeploymentCard,
  DeployMenu,
  deploymentTimeline,
  useDeploymentController,
} from "@/components/projects/story-workspace/deployment";
import {
  DevelopmentOutputTab,
  dirtyFileIds,
  type CodeDrafts,
} from "@/components/projects/story-workspace/development-output-tab";
import {
  SolutionDesignTab,
  useSolutionDesign,
} from "@/components/projects/story-workspace/solution-design-tab";
import type { TabProps } from "@/components/projects/story-workspace/workspace-ui";
import { EditUserStoryDialog } from "@/components/projects/user-story-dialogs";
import { Button } from "@/components/ui/button";
import { useGeneratedArtifacts } from "@/hooks/use-code-generation";
import { errorMessage, useRequirementAnalysis, useTechnicalDesigns, useUserStories } from "@/hooks/use-project-analysis";
import { useSetStoryCompleted, useStoryWorkspace } from "@/hooks/use-story-workspace";
import { useToast } from "@/hooks/use-toast";
import type { ProjectScope } from "@/lib/api/project-analysis";
import type { StoryRef, StoryWorkspace, WorkspaceSection } from "@/lib/api/story-workspace";
import type { PublicGeneratedArtifact, PublicProject, PublicTechnicalDesign, PublicUserStory } from "@/lib/api/types";
import { componentKey, defaultFile } from "@/lib/development-output";
import { groupStoriesByFeature, storyFeature } from "@/lib/user-stories";

const TABS: Array<{ value: WorkspaceSection; label: string }> = [
  { value: "design", label: "Solution design" },
  { value: "code", label: "Development output" },
  { value: "records", label: "Data Records" },
  { value: "tests", label: "Automated testing" },
];

const EMPTY_WORKSPACE: StoryWorkspace = {
  tasks: {},
  chats: { design: [], code: [], records: [], tests: [] },
  records: [],
  tests: [],
};

function initialTab(): WorkspaceSection {
  const value = new URLSearchParams(window.location.search).get("tab");
  return TABS.find((tab) => tab.value === value)?.value ?? "design";
}

function Padded({ children }: { children: ReactNode }) {
  return <div className="px-4 py-6 lg:px-8">{children}</div>;
}

export function UserStoryDetailClient({ projectId, storyId }: { projectId: string; storyId: string }) {
  return (
    <ProjectGate projectId={projectId} frame={Padded}>
      {(scope, project) => <StoryLoader key={storyId} scope={scope} project={project} storyId={storyId} />}
    </ProjectGate>
  );
}

function BackLink({ project }: { project: PublicProject }) {
  return (
    <Link
      href={`/projects/${project.id}`}
      aria-label={`Back to ${project.projectName}`}
      title={`Back to ${project.projectName}`}
      className="rounded p-1 text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
    >
      <ChevronLeft className="size-5" />
    </Link>
  );
}

function StoryLoader({ scope, project, storyId }: { scope: ProjectScope; project: PublicProject; storyId: string }) {
  const storyRef = { scope, storyId };
  const storiesQuery = useUserStories(scope);
  const designsQuery = useTechnicalDesigns(scope);
  const artifactsQuery = useGeneratedArtifacts(scope);
  const workspaceQuery = useStoryWorkspace(storyRef);

  if ([storiesQuery, designsQuery, artifactsQuery, workspaceQuery].some((query) => query.isLoading)) {
    return (
      <Padded>
        <PageSkeleton />
      </Padded>
    );
  }

  const stories = storiesQuery.data?.stories ?? [];
  const story = stories.find((item) => item.id === storyId);
  const loadError =
    (!storiesQuery.data && storiesQuery.error) ||
    (!designsQuery.data && designsQuery.error) ||
    (!artifactsQuery.data && artifactsQuery.error) ||
    (story && !workspaceQuery.data && workspaceQuery.error);

  if (!story || loadError) {
    return (
      <Padded>
        <div className="space-y-4">
          <div className="flex items-center gap-1 text-sm text-zinc-700">
            <BackLink project={project} />
            {project.projectName}
          </div>
          <ErrorAlert error={loadError || "User story not found"} />
        </div>
      </Padded>
    );
  }

  return (
    <StoryWorkspaceView
      storyRef={storyRef}
      project={project}
      story={story}
      stories={stories}
      design={designsQuery.data?.designs.find((item) => item.userStoryId === story.id)}
      artifacts={(artifactsQuery.data?.artifacts ?? []).filter((item) => item.userStoryId === story.id)}
      workspace={workspaceQuery.data?.workspace ?? EMPTY_WORKSPACE}
    />
  );
}

function assistantCopy(
  tab: WorkspaceSection,
  story: PublicUserStory,
  design: PublicTechnicalDesign | undefined,
  artifacts: PublicGeneratedArtifact[],
  workspace: StoryWorkspace,
): { intro: string; status?: string; placeholder?: string; todos?: Todo[]; event?: { text: string; at?: string }; canEdit: boolean } {
  const approved = design?.status === "approved";
  const waiting = { intro: "Approve the solution design to start this step. You can still ask me about this story.", canEdit: false };

  if (tab === "design") {
    if (!design) {
      return {
        intro: `I'm here to help with **${story.title}**. Ask me anything about this user story, or generate the solution design to get started.`,
        canEdit: false,
      };
    }
    const { implementationApproach, acceptanceCriteriaMappings = [] } = design.result;
    const by = workspace.designReviewer ? ` by ${workspace.designReviewer}` : "";
    const full = implementationApproach.summary;
    const summary = full.length > 600 ? `${full.slice(0, 600).replace(/\s+\S*$/, "")}…` : full;
    return {
      intro: approved
        ? summary
        : `${summary}\n\nPlease review the design and press **Approve Solution Design** to move on to the development output. Ask me here if you want any changes.`,
      todos: acceptanceCriteriaMappings.map((item) => ({ label: item.criterion, done: !item.unmappedReason })),
      event:
        design.status === "draft"
          ? undefined
          : { text: `Solution design was ${design.status}${by}`, at: design.reviewedAt },
      canEdit: !approved,
    };
  }
  if (tab === "code") {
    if (artifacts.length === 0) {
      return approved
        ? { intro: "Once the development output is generated, I can explain or change the files for you.", canEdit: false }
        : waiting;
    }
    const count = new Set(artifacts.filter((item) => item.action !== "reuse").map(componentKey)).size;
    const built =
      count > 0
        ? `The development output has **${count} ${count === 1 ? "component" : "components"}** in ${artifacts.length} ${artifacts.length === 1 ? "file" : "files"}, listed in \`package.xml\`.`
        : "This story reuses existing components, so there is nothing new to deploy.";
    return {
      intro: approved
        ? `${built} Ask me to explain a file or to change it.${count > 0 ? " Use **Deploy to Salesforce** to validate and deploy when you're ready." : ""}`
        : built,
      status: "Task completed",
      placeholder: "Ask to refine…",
      canEdit: approved,
    };
  }
  if (!approved) return waiting;
  if (tab === "records") {
    return {
      intro: `${workspace.recordsNote || "I can prepare the sample records this story needs."} Tell me which records to add or change.`,
      canEdit: true,
    };
  }
  const failed = workspace.tests.filter((test) => test.status === "failed").length;
  const passed = workspace.tests.filter((test) => test.status === "passed").length;
  return {
    intro:
      workspace.tests.length > 0
        ? `**${passed} passed** and **${failed} failed** out of ${workspace.tests.length} tests. I check each step against the generated code. Ask me about a result or tell me which tests to add.`
        : "I can write test scenarios for this story and check them against the generated code.",
    canEdit: true,
  };
}

function StoryWorkspaceView({
  storyRef,
  project,
  story,
  stories,
  design,
  artifacts,
  workspace,
}: {
  storyRef: StoryRef;
  project: PublicProject;
  story: PublicUserStory;
  stories: PublicUserStory[];
  design: PublicTechnicalDesign | undefined;
  artifacts: PublicGeneratedArtifact[];
  workspace: StoryWorkspace;
}) {
  const { showToast } = useToast();
  const [tab, setTab] = useState<WorkspaceSection>(initialTab);
  const [chat, setChat] = useState<Record<WorkspaceSection, boolean>>({
    design: true,
    code: true,
    records: true,
    tests: false,
  });
  const [fileId, setFileId] = useState<string | null>(null);
  const [editingStory, setEditingStory] = useState(false);
  const [codeDrafts, setCodeDrafts] = useState<CodeDrafts>({});
  const analysis = useRequirementAnalysis(storyRef.scope).data?.job?.result;
  const completion = useSetStoryCompleted(storyRef);

  useEffect(() => {
    const active = document.getElementById(`tab-${tab}`);
    const list = active?.parentElement;
    if (active && list && list.scrollWidth > list.clientWidth) {
      list.scrollLeft = active.offsetLeft - list.offsetLeft - 16;
    }
  }, [tab]);

  const goTo = (next: WorkspaceSection) => {
    setTab(next);
    const url = new URL(window.location.href);
    url.searchParams.set("tab", next);
    window.history.replaceState(null, "", url);
  };

  const controller = useSolutionDesign(
    storyRef,
    story,
    design,
    workspace.tasks.design?.status === "processing",
    () => goTo("code"),
  );
  const approved = design?.status === "approved";
  const completed = Boolean(story.completedAt);
  const approveHint = !design
    ? controller.generating
      ? "Wait for the solution design to finish generating"
      : "Generate the solution design first"
    : approved
      ? "Already approved. Continue to Development output"
      : completed
        ? "Reopen this user story first"
        : undefined;

  const deployment = useDeploymentController({
    storyRef,
    story,
    design,
    artifacts,
    workspace,
    dirty: dirtyFileIds(codeDrafts, artifacts).length > 0,
  });

  const setCompleted = (value: boolean) =>
    completion.mutate(value, {
      onSuccess: () =>
        showToast({ title: value ? "User story marked completed" : "User story reopened", variant: "success" }),
      onError: (error) =>
        showToast({ title: "Unable to update user story", description: errorMessage(error), variant: "error" }),
    });

  const props: TabProps = {
    storyRef,
    story,
    design,
    artifacts,
    workspace,
    chatOpen: chat[tab],
    onToggleChat: () => setChat((state) => ({ ...state, [tab]: !state[tab] })),
    onGoTo: goTo,
  };
  const copy = assistantCopy(tab, story, design, artifacts, workspace);
  if (tab === "code" && deployment.generating && artifacts.length > 0) {
    copy.intro = "I'm still writing the development output. Files appear in the tree as they are ready.";
    copy.status = undefined;
  }
  const locked = completed
    ? {
        text: "This user story is completed. Reopen it to make changes.",
        label: "Reopen User Story",
        pending: completion.isPending,
        onUnlock: () => setCompleted(false),
      }
    : tab === "design" && approved
      ? {
          text: "In read-only mode, want to make changes to the solution design?",
          label: "Edit Solution Design",
          pending: controller.busy,
          onUnlock: () => void controller.decide("reopen"),
        }
      : undefined;

  return (
    <div className="flex flex-1 flex-col bg-white font-[family-name:var(--font-geist-sans),ui-sans-serif,system-ui,sans-serif] text-zinc-900 lg:min-h-0">
      <header className="flex min-h-14 shrink-0 flex-wrap items-center justify-between gap-2 border-b border-zinc-200 px-3 py-2 lg:px-5">
        <div className="flex min-w-0 flex-1 basis-60 items-center gap-1">
          <BackLink project={project} />
          <h1 className="truncate text-base font-medium text-zinc-800" title={story.title}>
            <button
              type="button"
              disabled={completed}
              onClick={() => setEditingStory(true)}
              className="max-w-full truncate text-left enabled:hover:text-teal-700"
            >
              {story.title}
            </button>
          </h1>
          <span className="ml-1 hidden shrink-0 text-xs text-zinc-400 sm:inline">{story.storyId}</span>
        </div>
        <div className="flex items-center gap-2">
          {workspace.org ? (
            <span className="flex max-w-56 items-center gap-1.5 rounded-md border border-zinc-200 px-2 py-1 text-xs text-zinc-600">
              <Link2 className="size-3.5 shrink-0 text-sky-600" aria-hidden />
              <span className="truncate">{workspace.org.name}</span>
            </span>
          ) : (
            <Link
              href="/settings/connect"
              className="flex items-center gap-1.5 rounded-md border border-zinc-200 px-2 py-1 text-xs text-zinc-600 hover:bg-zinc-50"
            >
              <Link2 className="size-3.5 text-sky-600" aria-hidden />
              Connect org
            </Link>
          )}
          <span title={!completed && !approved ? "Approve the solution design first" : undefined}>
            <Button
              type="button"
              variant="outline"
              disabled={completion.isPending || (!completed && !approved)}
              className={cn(completed && "border-teal-600 bg-teal-50 text-teal-800")}
              onClick={() => setCompleted(!completed)}
            >
              {completion.isPending ? <Loader2 className="animate-spin" /> : <Check />}
              {completed ? "Completed · Reopen" : "Mark Completed"}
            </Button>
          </span>
        </div>
      </header>

      <div className="flex min-h-12 shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-zinc-200 px-4 py-1.5 lg:px-6">
        <div role="tablist" aria-label="User story steps" className="flex max-w-full items-center gap-2 overflow-x-auto">
          {TABS.map((item, index) => (
            <Fragment key={item.value}>
              {index > 0 ? <ChevronRight className="size-3.5 shrink-0 text-zinc-400" aria-hidden /> : null}
              <button
                type="button"
                role="tab"
                id={`tab-${item.value}`}
                aria-selected={tab === item.value}
                aria-controls="story-tabpanel"
                onClick={() => goTo(item.value)}
                className={cn(
                  "shrink-0 border-b-2 py-1.5 text-sm whitespace-nowrap",
                  tab === item.value
                    ? "border-teal-600 font-semibold text-zinc-900"
                    : "border-zinc-200 text-zinc-500 hover:text-zinc-900",
                )}
              >
                {`${index + 1}. ${item.label}`}
              </button>
            </Fragment>
          ))}
        </div>
        {tab === "design" ? (
          <span className="ml-auto flex shrink-0" title={approveHint}>
            <Button
              type="button"
              size="lg"
              className={cn("px-3.5", primaryButton)}
              disabled={controller.busy || !design || (completed && !approved)}
              onClick={() => (approved ? goTo("code") : void controller.decide("approve"))}
            >
              Approve Solution Design
              {controller.approving ? <Loader2 className="animate-spin" /> : <ChevronRight />}
            </Button>
          </span>
        ) : null}
        {tab === "code" ? <DeployMenu controller={deployment} /> : null}
      </div>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <div
          id="story-tabpanel"
          role="tabpanel"
          aria-labelledby={`tab-${tab}`}
          className="flex min-h-[28rem] min-w-0 flex-1 flex-col lg:min-h-0"
        >
          {tab === "design" ? (
            <SolutionDesignTab {...props} controller={controller} onEditStory={() => setEditingStory(true)} />
          ) : null}
          {tab === "code" ? (
            <DevelopmentOutputTab
              {...props}
              selectedId={fileId}
              onSelect={setFileId}
              deployment={deployment}
              drafts={codeDrafts}
              onDraftsChange={setCodeDrafts}
            />
          ) : null}
          {tab === "records" ? <DataRecordsTab {...props} /> : null}
          {tab === "tests" ? (
            <AutomatedTestingTab
              {...props}
              onOpenFile={(id) => {
                setFileId(id);
                goTo("code");
              }}
            />
          ) : null}
        </div>
        {chat[tab] ? (
          <AssistantPanel
            key={`${tab}:${Boolean(locked)}`}
            storyRef={storyRef}
            section={tab}
            workspace={workspace}
            {...copy}
            locked={locked}
            artifactId={tab === "code" ? (artifacts.find((a) => a.id === fileId) ?? defaultFile(artifacts))?.id : undefined}
            timeline={tab === "code" ? deploymentTimeline(deployment.data) : undefined}
            footer={
              tab === "code" && !completed && approved && deployment.data && !deployment.generating ? (
                <DeploymentCard controller={deployment} onShowResults={() => deployment.setShowResults(true)} />
              ) : undefined
            }
          />
        ) : null}
      </div>

      <DeployDialog controller={deployment} />

      {editingStory ? (
        <EditUserStoryDialog
          scope={storyRef.scope}
          story={story}
          feature={storyFeature(story, analysis)}
          features={groupStoriesByFeature(stories, analysis).map((group) => group.feature)}
          hasDesign={Boolean(design)}
          onClose={() => setEditingStory(false)}
        />
      ) : null}
    </div>
  );
}
