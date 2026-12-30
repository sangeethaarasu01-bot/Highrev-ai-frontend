"use client";

import { useMemo, useState } from "react";
import { Check, Download, Ellipsis, FileText, List, Pencil, Sparkles } from "lucide-react";
import {
  ActionMenu,
  ErrorAlert,
  Field,
  LoadingLine,
  primaryButton,
  StringList,
  TextArea,
  useSyncedDraft,
} from "@/components/projects/project-ui";
import { Markdown, markdownOutline } from "@/components/projects/story-workspace/markdown";
import {
  ChatToggle,
  EmptyState,
  Notice,
  Toolbar,
  type TabProps,
} from "@/components/projects/story-workspace/workspace-ui";
import { Button } from "@/components/ui/button";
import {
  isJobRunning,
  useGenerateTechnicalDesign,
  useReviewTechnicalDesign,
  useTechnicalDesignJob,
  useUpdateTechnicalDesign,
} from "@/hooks/use-project-analysis";
import { useRefreshWorkspace } from "@/hooks/use-story-workspace";
import { useToast } from "@/hooks/use-toast";
import type { StoryRef } from "@/lib/api/story-workspace";
import type { PublicTechnicalDesign, PublicUserStory, TechnicalDesignResult } from "@/lib/api/types";
import { designToMarkdown, downloadText, formatSavedAt } from "@/lib/solution-design";
import { splitLines } from "@/lib/user-stories";

const LIST_FIELDS = [
  ["executionSequence", "Implementation steps"],
  ["dependencies", "Dependencies"],
  ["technicalConsiderations", "Technical considerations"],
  ["securityConsiderations", "Security considerations"],
  ["governorLimitConsiderations", "Governor limit considerations"],
  ["potentialRisks", "Potential risks"],
  ["assumptions", "Assumptions"],
] as const;

function toDraft(result: TechnicalDesignResult | undefined) {
  const approach = result?.implementationApproach;
  const lines = (key: (typeof LIST_FIELDS)[number][0]) =>
    ((key === "assumptions" ? result?.assumptions : approach?.[key]) ?? []).join("\n");
  return {
    summary: approach?.summary ?? "",
    what: approach?.whatNeedsToBeImplemented ?? "",
    executionSequence: lines("executionSequence"),
    dependencies: lines("dependencies"),
    technicalConsiderations: lines("technicalConsiderations"),
    securityConsiderations: lines("securityConsiderations"),
    governorLimitConsiderations: lines("governorLimitConsiderations"),
    potentialRisks: lines("potentialRisks"),
    assumptions: lines("assumptions"),
  };
}

/** Design state shared by the tab bar actions, the document, and the assistant. */
export function useSolutionDesign(
  storyRef: StoryRef,
  story: PublicUserStory,
  design: PublicTechnicalDesign | undefined,
  chatRunning: boolean,
  onApproved: () => void,
) {
  const { scope } = storyRef;
  const { showToast } = useToast();
  const jobQuery = useTechnicalDesignJob(scope, story.id);
  const generate = useGenerateTechnicalDesign(scope, story.id);
  const update = useUpdateTechnicalDesign(scope);
  const review = useReviewTechnicalDesign(scope);
  const refreshWorkspace = useRefreshWorkspace(storyRef);

  const initial = toDraft(design?.result);
  const [draft, setDraft] = useSyncedDraft(initial, `${design?.version}:${design?.editedAt ?? ""}`);
  const [editing, setEditing] = useState(false);
  const [validation, setValidation] = useState<string | null>(null);

  const job = jobQuery.data?.job;
  const generating = isJobRunning(job?.status) || generate.isPending;
  const busy = generating || chatRunning || update.isPending || review.isPending;
  const dirty = (Object.keys(initial) as Array<keyof typeof initial>).some(
    (key) => draft[key] !== initial[key],
  );

  function reset() {
    setValidation(null);
    update.reset();
    review.reset();
    generate.reset();
  }

  async function save() {
    if (!design) return false;
    if (!draft.summary.trim() || !draft.what.trim()) {
      setValidation("Solution approach and what will be implemented are required.");
      return false;
    }
    reset();
    try {
      await update.mutateAsync({
        designId: design.id,
        input: {
          implementationSummary: draft.summary.trim(),
          whatNeedsToBeImplemented: draft.what.trim(),
          executionSequence: splitLines(draft.executionSequence),
          dependencies: splitLines(draft.dependencies),
          technicalConsiderations: splitLines(draft.technicalConsiderations),
          securityConsiderations: splitLines(draft.securityConsiderations),
          governorLimitConsiderations: splitLines(draft.governorLimitConsiderations),
          potentialRisks: splitLines(draft.potentialRisks),
          assumptions: splitLines(draft.assumptions),
        },
      });
      setEditing(false);
      return true;
    } catch {
      return false;
    }
  }

  async function decide(decision: "approve" | "reject" | "reopen") {
    if (!design) return;
    if (decision === "approve" && editing && dirty && !(await save())) return;
    reset();
    try {
      await review.mutateAsync({ designId: design.id, decision });
    } catch {
      return;
    }
    setEditing(false);
    void refreshWorkspace();
    if (decision === "approve") {
      showToast({ title: "Solution design approved", variant: "success" });
      onApproved();
    }
  }

  return {
    draft,
    setDraft,
    dirty,
    editing,
    generating,
    approving: review.isPending && review.variables?.decision === "approve",
    busy,
    error: validation ?? update.error ?? review.error ?? generate.error ?? jobQuery.error ?? job?.errorMessage,
    start: () => {
      reset();
      generate.mutate({ regenerateDesignId: design?.id, approveStory: story.status !== "approved" });
    },
    edit: () => setEditing(true),
    cancel: () => {
      reset();
      setDraft(initial);
      setEditing(false);
    },
    save: async () => {
      if (await save()) showToast({ title: "Changes saved", variant: "success" });
    },
    decide,
  };
}

export function SolutionDesignTab({
  story,
  design,
  chatOpen,
  onToggleChat,
  controller,
  onEditStory,
}: TabProps & {
  controller: ReturnType<typeof useSolutionDesign>;
  onEditStory: () => void;
}) {
  const [outlineOpen, setOutlineOpen] = useState(false);
  const source = useMemo(() => (design ? designToMarkdown(design.result) : ""), [design]);
  const outline = useMemo(() => markdownOutline(source), [source]);
  const toggle = <ChatToggle open={chatOpen} onToggle={onToggleChat} />;

  if (!design) {
    return (
      <>
        <Toolbar actions={toggle}>
          <span className="font-medium text-zinc-900">Solution design</span>
        </Toolbar>
        {controller.generating ? (
          <EmptyState busy title="Generating the solution design…">
            This can take a few minutes. The design appears here when it is ready.
          </EmptyState>
        ) : (
          <div className="flex-1 overflow-y-auto px-4 py-8">
            <div className="mx-auto max-w-2xl space-y-6">
              <div className="space-y-2">
                <p className="flex items-center gap-2 text-sm text-zinc-500">
                  <FileText className="size-4" aria-hidden />
                  {story.storyId} · {story.priority} priority
                </p>
                <h2 className="text-xl font-semibold text-zinc-900">
                  {story.status === "approved" ? "No solution design yet" : "Review this user story"}
                </h2>
                <p className="text-sm leading-6 text-zinc-500">
                  {story.status === "approved"
                    ? "AI drafts a Salesforce solution from this story, the project requirements, and your org metadata."
                    : story.status === "rejected"
                      ? "This story was rejected. Approve it to generate a solution design."
                      : "Check the story below. Approving it starts the solution design."}
                </p>
              </div>
              <div className="space-y-5 rounded-xl border border-zinc-200 p-5">
                <p className="text-[15px] leading-7 whitespace-pre-wrap text-zinc-800">{story.statement}</p>
                {story.description !== story.statement ? (
                  <p className="text-sm leading-6 whitespace-pre-wrap text-zinc-600">{story.description}</p>
                ) : null}
                <StringList title="Acceptance criteria" items={story.acceptanceCriteria} hideEmpty />
                {story.reviewNote ? (
                  <p className="text-sm text-zinc-600">Review note: {story.reviewNote}</p>
                ) : null}
              </div>
              <ErrorAlert error={controller.error} />
              <div className="flex flex-wrap gap-2">
                <Button type="button" size="lg" className={`px-4 ${primaryButton}`} onClick={controller.start}>
                  <Sparkles />
                  {story.status === "approved" ? "Generate Solution Design" : "Approve and Generate Design"}
                </Button>
                <Button type="button" size="lg" variant="outline" onClick={onEditStory}>
                  <Pencil />
                  Edit user story
                </Button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  const approved = design.status === "approved";
  const locked = approved || Boolean(story.completedAt);

  return (
    <>
      <Toolbar
        actions={
          controller.editing ? (
            <>
              <Button type="button" size="sm" variant="outline" onClick={controller.cancel}>
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                className={primaryButton}
                disabled={!controller.dirty || controller.busy}
                onClick={() => void controller.save()}
              >
                Save
              </Button>
              {toggle}
            </>
          ) : (
            <>
              {!locked ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={controller.busy}
                  onClick={controller.edit}
                >
                  <Pencil />
                  Edit
                </Button>
              ) : null}
              <div className="flex items-center rounded-lg border border-zinc-200 bg-white">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Table of contents"
                  title="Table of contents"
                  aria-pressed={outlineOpen}
                  onClick={() => setOutlineOpen((value) => !value)}
                >
                  <List />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Download solution design"
                  title="Download solution design"
                  onClick={() => downloadText(`${story.storyId}-solution-design.md`, source, "text/markdown")}
                >
                  <Download />
                </Button>
                {toggle}
              </div>
              {!locked ? (
                <ActionMenu
                  label="Solution design actions"
                  icon={<Ellipsis />}
                  items={[
                    {
                      label: "Regenerate design",
                      disabled: controller.busy || story.status !== "approved",
                      onSelect: controller.start,
                    },
                    {
                      label: "Reject design",
                      destructive: true,
                      disabled: controller.busy || design.status === "rejected",
                      onSelect: () => void controller.decide("reject"),
                    },
                  ]}
                />
              ) : null}
            </>
          )
        }
      >
        <span className="text-xs text-zinc-600">
          {approved
            ? "Read-only (approved for development)"
            : story.completedAt
              ? "Read-only (story completed)"
              : design.status === "rejected"
                ? "Rejected"
                : controller.editing
                  ? "Editing"
                  : "Draft"}
        </span>
        <span className="flex items-center gap-1 text-xs text-zinc-500">
          <Check className="size-3.5" aria-hidden />
          Saved at {formatSavedAt(design.editedAt ?? design.updatedAt)}
        </span>
      </Toolbar>

      <Notice>
        <ErrorAlert error={controller.error} />
        {controller.generating ? (
          <LoadingLine>Regenerating the solution design. This can take a few minutes.</LoadingLine>
        ) : null}
      </Notice>

      {controller.editing && !locked ? (
        <div className="flex-1 overflow-y-auto px-4 py-6">
          <div className="mx-auto max-w-3xl space-y-5">
            <p className="text-sm text-zinc-500">
              To change Salesforce components or acceptance criteria coverage, ask the assistant.
            </p>
            {(
              [
                ["summary", "Solution approach"],
                ["what", "What will be implemented"],
              ] as const
            ).map(([key, label]) => (
              <Field key={key} id={`design-${key}`} label={label}>
                <TextArea
                  id={`design-${key}`}
                  rows={6}
                  maxLength={8000}
                  value={controller.draft[key]}
                  onChange={(e) => controller.setDraft({ ...controller.draft, [key]: e.target.value })}
                />
              </Field>
            ))}
            {LIST_FIELDS.map(([key, label]) => (
              <Field key={key} id={`design-${key}`} label={`${label} (one per line)`}>
                <TextArea
                  id={`design-${key}`}
                  rows={4}
                  value={controller.draft[key]}
                  onChange={(e) => controller.setDraft({ ...controller.draft, [key]: e.target.value })}
                />
              </Field>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          {outlineOpen ? (
            <nav
              aria-label="Table of contents"
              className="max-h-60 shrink-0 overflow-y-auto border-b border-zinc-200 p-3 md:max-h-none md:w-56 md:border-r md:border-b-0"
            >
              <ul className="space-y-0.5">
                {outline.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      className="w-full rounded px-2 py-1.5 text-left text-xs leading-5 break-words text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
                      onClick={() =>
                        document.getElementById(item.id)?.scrollIntoView({ behavior: "smooth", block: "start" })
                      }
                    >
                      {item.text}
                    </button>
                  </li>
                ))}
              </ul>
            </nav>
          ) : null}
          <article className="min-w-0 flex-1 overflow-y-auto px-5 py-8 lg:px-10">
            <div className="mx-auto max-w-3xl">
              <Markdown source={source} />
            </div>
          </article>
        </div>
      )}
    </>
  );
}
