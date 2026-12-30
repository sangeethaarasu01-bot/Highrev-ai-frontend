"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  ChevronDown,
  ChevronRight,
  Ellipsis,
  EllipsisVertical,
  Folder,
  ListChecks,
  Loader2,
  Pencil,
  Plus,
  Sparkles,
  X,
} from "lucide-react";
import { ProjectDetailsDrawer } from "@/components/projects/project-details-drawer";
import {
  ActionMenu,
  Breadcrumb,
  ConfirmDeleteModal,
  ErrorAlert,
  LoadingLine,
  Modal,
  primaryButton,
  ProjectGate,
  StatusPill,
} from "@/components/projects/project-ui";
import { RequirementAnalysisPanel } from "@/components/projects/requirement-analysis-panel";
import {
  AddUserStoryDialog,
  EditUserStoryDialog,
  UpdateUserStoriesDialog,
} from "@/components/projects/user-story-dialogs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useGeneratedArtifacts } from "@/hooks/use-code-generation";
import {
  errorMessage,
  isJobRunning,
  useDeleteUserStory,
  useDocumentProcessing,
  useRequirementAnalysis,
  useReviewUserStory,
  useStoryGeneration,
  useStoryPipeline,
  useTechnicalDesigns,
  useUserStories,
  type ReviewDecision,
} from "@/hooks/use-project-analysis";
import { useDeleteProjectMutation, useUpdateProjectMutation } from "@/hooks/use-projects";
import { useToast } from "@/hooks/use-toast";
import { downloadGeneratedZip } from "@/lib/api/code-generation";
import type { ProjectScope } from "@/lib/api/project-analysis";
import type { PublicProject, PublicUserStory } from "@/lib/api/types";
import { PROJECT_NAME_MAX_LENGTH } from "@/lib/project-files";
import {
  groupStoriesByFeature,
  ownerInitial,
  storyFeature,
  storyProgress,
} from "@/lib/user-stories";

type Dialog =
  | { kind: "add" | "update" | "details" | "requirements" | "delete-project" }
  | { kind: "delete-story" | "edit-story"; story: PublicUserStory };

const ROW_GRID =
  "lg:grid lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1.2fr)_9rem_11.5rem] lg:items-start lg:gap-6";

export function ProjectDetailClient({ projectId }: { projectId: string }) {
  return (
    <ProjectGate projectId={projectId}>
      {(scope, project) => <ProjectStories key={project.id} scope={scope} project={project} />}
    </ProjectGate>
  );
}

function ProjectStories({ scope, project }: { scope: ProjectScope; project: PublicProject }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());

  const storiesQuery = useUserStories(scope);
  const processingQuery = useDocumentProcessing(scope);
  const analysisQuery = useRequirementAnalysis(scope);
  const generationQuery = useStoryGeneration(scope);
  const designsQuery = useTechnicalDesigns(scope);
  const artifactsQuery = useGeneratedArtifacts(scope);
  const pipeline = useStoryPipeline(scope);
  const review = useReviewUserStory(scope);
  const deleteStory = useDeleteUserStory(scope);
  const deleteProject = useDeleteProjectMutation(scope.workspaceId);

  const stories = storiesQuery.data?.stories ?? [];
  const analysisJob = analysisQuery.data?.job;
  const generationJob = generationQuery.data?.job;
  const designs = designsQuery.data?.designs ?? [];
  const artifacts = artifactsQuery.data?.artifacts ?? [];
  const groups = groupStoriesByFeature(stories, analysisJob?.result);

  const generating =
    pipeline.running || isJobRunning(analysisJob?.status) || isJobRunning(generationJob?.status);
  const stage = isJobRunning(generationJob?.status)
    ? "Generating user stories…"
    : isJobRunning(processingQuery.data?.status)
      ? "Processing documents…"
      : isJobRunning(analysisJob?.status)
        ? "Analyzing requirements…"
        : "Preparing…";
  const generationError = generating
    ? null
    : (pipeline.error ??
      (analysisJob?.status === "failed"
        ? (analysisJob.errorMessage ?? "Requirement analysis failed")
        : null) ??
      (generationJob?.status === "failed"
        ? (generationJob.errorMessage ?? "User story generation failed")
        : null));

  const close = () => {
    setDialog(null);
    deleteStory.reset();
    deleteProject.reset();
  };

  const generate = (force: boolean) =>
    pipeline.start(
      { force },
      {
        onSuccess: (job) =>
          showToast({
            title:
              job.storyCount > 0
                ? `${job.storyCount} user ${job.storyCount === 1 ? "story" : "stories"} generated`
                : "No new user stories were generated",
            description:
              job.storyCount > 0
                ? undefined
                : "Add more detail to the project prompt and try again.",
            variant: job.storyCount > 0 || force ? "success" : "error",
          }),
      },
    );

  const decide = (story: PublicUserStory, decision: ReviewDecision) =>
    review.mutate(
      { storyId: story.id, decision },
      {
        onSuccess: () =>
          showToast({
            title: `${story.storyId} ${decision === "approve" ? "approved" : "rejected"}`,
            variant: "success",
          }),
        onError: (error) =>
          showToast({
            title: "Unable to update user story",
            description: errorMessage(error),
            variant: "error",
          }),
      },
    );

  const toggle = (feature: string) =>
    setCollapsed((current) => {
      const next = new Set(current);
      if (!next.delete(feature)) next.add(feature);
      return next;
    });

  const storyHref = (story: PublicUserStory) => `/projects/${project.id}/user-stories/${story.id}`;

  return (
    <div className="w-full space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <Breadcrumb trail={[{ href: "/projects", label: "Projects" }]}>
          <Folder className="size-5 shrink-0 text-sky-600" aria-hidden />
          <ProjectName scope={scope} name={project.projectName} />
        </Breadcrumb>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" onClick={() => setDialog({ kind: "add" })}>
            <Plus />
            Add User Story
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={generating}
            onClick={() => setDialog({ kind: "update" })}
          >
            {generating ? <Loader2 className="animate-spin" /> : null}
            Update User Stories
          </Button>
          <ActionMenu
            label="Project actions"
            icon={<Ellipsis />}
            bordered
            items={[
              { label: "Project details", onSelect: () => setDialog({ kind: "details" }) },
              {
                label: "Requirement analysis",
                onSelect: () => setDialog({ kind: "requirements" }),
              },
              {
                label: "Download generated code",
                disabled: !artifacts.some((item) => item.action !== "reuse"),
                onSelect: () =>
                  downloadGeneratedZip(scope).catch((error: unknown) =>
                    showToast({
                      title: "Unable to download code",
                      description: errorMessage(error),
                      variant: "error",
                    }),
                  ),
              },
              {
                label: "Delete project",
                destructive: true,
                onSelect: () => setDialog({ kind: "delete-project" }),
              },
            ]}
          />
        </div>
      </header>

      <ErrorAlert error={storiesQuery.error ?? generationError} />

      {generating && stories.length > 0 ? (
        <div className="rounded-lg border border-teal-100 bg-teal-50/60 px-4 py-3">
          <LoadingLine>{stage}</LoadingLine>
        </div>
      ) : null}

      <div className="rounded-lg border border-zinc-200 bg-white">
        <div
          aria-hidden
          className={`hidden rounded-t-lg bg-zinc-50 px-4 py-3 text-sm text-zinc-500 ${ROW_GRID}`}
        >
          <span>Title</span>
          <span>User story</span>
          <span>Status</span>
          <span />
        </div>

        {storiesQuery.isLoading || analysisQuery.isLoading ? (
          <div className="space-y-3 p-4">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : stories.length === 0 && !storiesQuery.isError ? (
          <div className="flex flex-col items-center px-6 py-16 text-center">
            {generating ? (
              <>
                <Loader2 className="size-8 animate-spin text-teal-600" aria-hidden />
                <h2 role="status" className="mt-4 text-base font-semibold text-zinc-900">
                  {stage}
                </h2>
                <p className="mt-1 max-w-md text-sm text-zinc-500">
                  This can take a few minutes. Your user stories will appear here when they are
                  ready.
                </p>
              </>
            ) : (
              <>
                <ListChecks className="size-9 text-zinc-400" aria-hidden />
                <h2 className="mt-4 text-base font-semibold text-zinc-900">No user stories yet</h2>
                <p className="mt-1 max-w-md text-sm text-zinc-500">
                  Let AI analyze the project prompt and documents to create user stories, or add
                  one yourself.
                </p>
                <Button
                  type="button"
                  size="lg"
                  className={`mt-5 px-4 ${primaryButton}`}
                  onClick={() => generate(generationJob?.status === "completed")}
                >
                  <Sparkles />
                  Generate user stories
                </Button>
              </>
            )}
          </div>
        ) : (
          groups.map((group) => {
            const open = !collapsed.has(group.feature);
            return (
              <section key={group.feature} aria-label={`Feature: ${group.feature}`}>
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => toggle(group.feature)}
                  className="flex w-full items-center gap-2 bg-zinc-100 px-4 py-2.5 text-left text-sm hover:bg-zinc-200/70"
                >
                  {open ? (
                    <ChevronDown className="size-4 shrink-0 text-zinc-600" aria-hidden />
                  ) : (
                    <ChevronRight className="size-4 shrink-0 text-zinc-600" aria-hidden />
                  )}
                  <span>
                    <span className="text-zinc-500">Feature: </span>
                    <span className="font-medium text-zinc-900">{group.feature}</span>
                  </span>
                </button>
                {open ? (
                  <ul className="divide-y divide-zinc-100">
                    {group.stories.map((story) => {
                      const progress = storyProgress(
                        story,
                        designs.find((item) => item.userStoryId === story.id),
                        artifacts.filter((item) => item.userStoryId === story.id),
                      );
                      return (
                        <li key={story.id} className={`space-y-3 px-4 py-4 lg:space-y-0 ${ROW_GRID}`}>
                          <div className="min-w-0">
                            <Link
                              href={storyHref(story)}
                              className="text-sm leading-6 font-medium text-zinc-900 hover:text-teal-700"
                            >
                              {story.title}
                            </Link>
                            <p className="mt-1 text-xs text-zinc-400">
                              {story.storyId} · {story.priority}
                            </p>
                          </div>
                          <p
                            className="max-h-36 overflow-y-auto pr-2 text-sm leading-6 whitespace-pre-wrap text-zinc-700"
                          >
                            {story.statement}
                          </p>
                          {/* One hover area so Open stays visible on the way from Status to it. */}
                          <div className="group/status space-y-3 lg:col-span-2 lg:-my-4 lg:grid lg:grid-cols-subgrid lg:items-start lg:self-stretch lg:space-y-0 lg:py-4">
                            <div className="lg:pt-0.5">
                              <StatusPill tone={progress.tone}>{progress.label}</StatusPill>
                            </div>
                            <div className="flex items-center justify-between gap-2 lg:justify-end">
                              <span
                                role="img"
                                title={project.createdBy.fullName}
                                aria-label={`Owner ${project.createdBy.fullName}`}
                                className="flex size-7 shrink-0 items-center justify-center rounded-full bg-teal-700 text-xs font-semibold text-white lg:mr-3"
                              >
                                {ownerInitial(project.createdBy.fullName)}
                              </span>
                              <div className="flex items-center gap-2">
                                <ActionMenu
                                  label={`Actions for ${story.storyId}`}
                                  icon={<EllipsisVertical />}
                                  items={[
                                    {
                                      label: "Edit",
                                      disabled: Boolean(story.completedAt),
                                      onSelect: () => setDialog({ kind: "edit-story", story }),
                                    },
                                    {
                                      label: "Approve",
                                      disabled: story.status === "approved" || review.isPending,
                                      onSelect: () => decide(story, "approve"),
                                    },
                                    {
                                      label: "Reject",
                                      disabled: story.status === "rejected" || review.isPending,
                                      onSelect: () => decide(story, "reject"),
                                    },
                                    {
                                      label: "Delete",
                                      destructive: true,
                                      onSelect: () => setDialog({ kind: "delete-story", story }),
                                    },
                                  ]}
                                />
                                <Link
                                  href={storyHref(story)}
                                  aria-label={`Open ${story.title}`}
                                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-zinc-200 bg-white px-3 text-sm font-medium text-zinc-900 shadow-xs transition-opacity hover:bg-zinc-50 lg:[@media(hover:hover)]:not-group-hover/status:not-focus-visible:opacity-0"
                                >
                                  Open
                                  <ChevronRight className="size-4" aria-hidden />
                                </Link>
                              </div>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
              </section>
            );
          })
        )}
      </div>

      {dialog?.kind === "add" ? (
        <AddUserStoryDialog
          scope={scope}
          features={groups.map((group) => group.feature)}
          onClose={close}
        />
      ) : null}
      {dialog?.kind === "edit-story" ? (
        <EditUserStoryDialog
          scope={scope}
          story={dialog.story}
          feature={storyFeature(dialog.story, analysisJob?.result)}
          features={groups.map((group) => group.feature)}
          hasDesign={designs.some((item) => item.userStoryId === dialog.story.id)}
          onClose={close}
        />
      ) : null}
      {dialog?.kind === "update" ? (
        <UpdateUserStoriesDialog
          scope={scope}
          project={project}
          onStart={() => generate(true)}
          onClose={close}
        />
      ) : null}
      {dialog?.kind === "details" ? (
        <ProjectDetailsDrawer workspaceId={scope.workspaceId} project={project} onClose={close} />
      ) : null}
      {dialog?.kind === "requirements" ? (
        <Modal title="Requirement analysis" wide onClose={close}>
          <RequirementAnalysisPanel scope={scope} />
        </Modal>
      ) : null}
      {dialog?.kind === "delete-story" ? (
        <ConfirmDeleteModal
          title="Delete user story"
          pending={deleteStory.isPending}
          error={deleteStory.error}
          onClose={close}
          onConfirm={() =>
            deleteStory.mutate(dialog.story.id, {
              onSuccess: () => {
                showToast({ title: "User story deleted", variant: "success" });
                close();
              },
            })
          }
        >
          Delete <span className="font-medium">{dialog.story.title}</span>? Its solution
          design, development output, data records, and tests will also be removed.
        </ConfirmDeleteModal>
      ) : null}
      {dialog?.kind === "delete-project" ? (
        <ConfirmDeleteModal
          title="Delete project"
          pending={deleteProject.isPending}
          error={deleteProject.error}
          onClose={close}
          onConfirm={() =>
            deleteProject.mutate(project.id, {
              onSuccess: () => {
                showToast({ title: "Project deleted", variant: "success" });
                router.push("/projects");
              },
            })
          }
        >
          Delete <span className="font-medium">{project.projectName}</span>? This removes the
          project and its documents from this workspace.
        </ConfirmDeleteModal>
      ) : null}
    </div>
  );
}

function ProjectName({ scope, name }: { scope: ProjectScope; name: string }) {
  const update = useUpdateProjectMutation(scope.workspaceId, scope.projectId);
  const { showToast } = useToast();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(name);

  if (!editing) {
    return (
      <div className="flex min-w-0 items-center gap-1">
        <h1 className="min-w-0 text-xl font-medium break-words text-zinc-900">{name}</h1>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Rename project"
          className="text-zinc-500"
          onClick={() => {
            setValue(name);
            setEditing(true);
          }}
        >
          <Pencil />
        </Button>
      </div>
    );
  }

  return (
    <form
      className="flex min-w-0 items-center gap-1"
      onSubmit={(event) => {
        event.preventDefault();
        const next = value.trim();
        if (!next) return;
        if (next === name) {
          setEditing(false);
          return;
        }
        update.mutate(
          { projectName: next },
          {
            onSuccess: () => setEditing(false),
            onError: (error) =>
              showToast({
                title: "Unable to rename project",
                description: errorMessage(error),
                variant: "error",
              }),
          },
        );
      }}
    >
      <Input
        autoFocus
        aria-label="Project name"
        className="w-72 max-w-full border-zinc-200 bg-white text-zinc-900"
        maxLength={PROJECT_NAME_MAX_LENGTH}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") setEditing(false);
        }}
      />
      <Button
        type="submit"
        variant="ghost"
        size="icon-sm"
        aria-label="Save project name"
        disabled={update.isPending || !value.trim()}
      >
        <Check />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label="Cancel rename"
        onClick={() => setEditing(false)}
      >
        <X />
      </Button>
    </form>
  );
}
