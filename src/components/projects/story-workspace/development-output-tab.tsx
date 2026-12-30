"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { cn } from "cn";
import { Check, ChevronDown, Code2, Download, FileText, List, Loader2, Lock, RefreshCw, Sparkles } from "lucide-react";
import { ActionMenu, ErrorAlert, LoadingLine, Modal, primaryButton } from "@/components/projects/project-ui";
import { CodeEditor } from "@/components/projects/story-workspace/code-editor";
import { DeploymentResults, type DeploymentController } from "@/components/projects/story-workspace/deployment";
import { FileTree, type FileMark } from "@/components/projects/story-workspace/file-tree";
import { Markdown } from "@/components/projects/story-workspace/markdown";
import { ChatToggle, EmptyState, Notice, Toolbar, type TabProps } from "@/components/projects/story-workspace/workspace-ui";
import { Button } from "@/components/ui/button";
import {
  useCodeGenerationJob,
  useGenerateCode,
  useGeneratedArtifact,
  useGeneratedArtifacts,
  useUpdateGeneratedArtifact,
} from "@/hooks/use-code-generation";
import { useSetFileIncluded } from "@/hooks/use-deployment";
import { errorMessage, isJobRunning } from "@/hooks/use-project-analysis";
import { useGenerateCodeDocument } from "@/hooks/use-story-workspace";
import { useToast } from "@/hooks/use-toast";
import { downloadGeneratedZip } from "@/lib/api/code-generation";
import type { PublicCodeGenerationJob, PublicGeneratedArtifact } from "@/lib/api/types";
import {
  componentKey,
  defaultFile,
  excludedComponents,
  MANIFEST_ID,
  plannedFiles,
  type TreeFile,
} from "@/lib/development-output";
import { downloadText, formatSavedAt } from "@/lib/solution-design";

const ACTION_LABELS = { create: "New", reuse: "Reused", propose_change: "Modified" };

// One automatic start per design while the app is open.
const autoStarted = new Set<string>();
const RETRY_AFTER_MS = 30 * 60_000;

/** Generation starts on its own the first time, and again after an old failure. */
function shouldAutoStart(job: PublicCodeGenerationJob | null) {
  if (!job) return true;
  if (job.status !== "failed") return false;
  return Date.now() - new Date(job.failedAt ?? job.updatedAt).getTime() > RETRY_AFTER_MS;
}

/** Unsaved edits per file, tied to the revision they started from. */
export type CodeDrafts = Record<string, { revision: string; content: string }>;
const revisionOf = (file: PublicGeneratedArtifact) => `${file.version}:${file.editedAt ?? ""}`;
const normalize = (value: string) => value.replace(/\r\n?/g, "\n");

export function dirtyFileIds(drafts: CodeDrafts, files: PublicGeneratedArtifact[]) {
  return files.filter((file) => drafts[file.id]?.revision === revisionOf(file)).map((file) => file.id);
}

export function NeedsApproval({ onGoTo }: Pick<TabProps, "onGoTo">) {
  return (
    <EmptyState
      icon={<Lock />}
      title="Approve the solution design first"
      action={
        <Button type="button" variant="outline" onClick={() => onGoTo("design")}>
          Go to Solution design
        </Button>
      }
    >
      This step uses the approved solution design.
    </EmptyState>
  );
}

export function DevelopmentOutputTab({
  storyRef,
  story,
  design,
  artifacts,
  workspace,
  chatOpen,
  onToggleChat,
  onGoTo,
  selectedId,
  onSelect,
  deployment,
  drafts,
  onDraftsChange,
}: TabProps & {
  selectedId: string | null;
  onSelect: (id: string) => void;
  deployment: DeploymentController;
  drafts: CodeDrafts;
  onDraftsChange: (update: (drafts: CodeDrafts) => CodeDrafts) => void;
}) {
  const { scope } = storyRef;
  const { showToast } = useToast();
  const designId = design?.id ?? null;
  const jobQuery = useCodeGenerationJob(scope, designId);
  const generate = useGenerateCode(scope, designId);
  const update = useUpdateGeneratedArtifact(scope);
  const include = useSetFileIncluded(storyRef);
  const writeDocument = useGenerateCodeDocument(storyRef);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [view, setView] = useState<"code" | "document">("code");
  const [treeOpen, setTreeOpen] = useState(true);
  const [compare, setCompare] = useState<{ fileId: string; versionId: string } | null>(null);
  const [confirmRegenerate, setConfirmRegenerate] = useState(false);

  const job = jobQuery.data?.job;
  const components = design?.result.components;
  const planned = useMemo(() => plannedFiles(components ?? []), [components]);
  const autoStart =
    designId !== null &&
    design?.status === "approved" &&
    !story.completedAt &&
    artifacts.length === 0 &&
    planned.length > 0 &&
    jobQuery.isSuccess &&
    shouldAutoStart(job ?? null) &&
    !autoStarted.has(designId);
  const { mutate: startGeneration } = generate;
  useEffect(() => {
    if (!autoStart || !designId || autoStarted.has(designId)) return;
    autoStarted.add(designId);
    startGeneration(false);
  }, [autoStart, designId, startGeneration]);
  const arriving =
    useGeneratedArtifacts(scope).isFetching &&
    artifacts.length === 0 &&
    (job?.artifactCount ?? 0) > 0 &&
    !isJobRunning(job?.status);
  const generating = isJobRunning(job?.status) || generate.isPending || autoStart || arriving;
  const task = workspace.tasks.code;
  const taskRunning = task?.status === "processing";
  const chatRunning = taskRunning && task.kind === "chat";
  const approved = design?.status === "approved";
  const completed = Boolean(story.completedAt);
  const busy = generating || chatRunning || deployment.running;
  const canGenerate = approved && !completed && !busy;

  const empty = artifacts.length === 0;
  const incomplete = job?.status === "failed" || job?.status === "completed_with_errors";
  const manifest = empty ? undefined : deployment.data?.manifest;
  const manifestPath = manifest?.path;
  const treeFiles = useMemo<TreeFile[]>(() => {
    const ready = new Set(artifacts.map((item) => item.category));
    const waiting =
      artifacts.length === 0 || generating || incomplete
        ? planned.filter((item) => item.planned && !ready.has(item.planned.category))
        : [];
    return [
      ...artifacts.map((item) => ({ id: item.id, name: item.fileName, path: item.packagePath, artifact: item })),
      ...waiting,
      ...(manifestPath ? [{ id: MANIFEST_ID, name: "package.xml", path: manifestPath }] : []),
    ];
  }, [artifacts, manifestPath, planned, generating, incomplete]);

  const showManifest = selectedId === MANIFEST_ID && Boolean(manifest);
  const waitingFile = treeFiles.find((item) => item.planned && item.id === selectedId);
  // Stay on the same file once its generated version arrives.
  const selected =
    showManifest || waitingFile
      ? undefined
      : (artifacts.find(
          (item) => item.id === selectedId || `planned:${item.packagePath}`.toLowerCase() === selectedId?.toLowerCase(),
        ) ?? defaultFile(artifacts));
  const detail = useGeneratedArtifact(scope, selected?.id ?? null);
  const file = detail.data?.artifact;
  const versions = detail.data?.versions ?? [];
  const error =
    generate.error ?? downloadError ?? update.error ?? include.error ?? jobQuery.error ?? (generating ? undefined : job?.errorMessage);
  const toggle = <ChatToggle open={chatOpen} onToggle={onToggleChat} />;

  // Write the summary the first time someone opens it.
  const summary = deployment.data?.document;
  const writing =
    writeDocument.isPending ||
    (taskRunning && task.kind === "generate") ||
    // The finished document arrives with the next refresh.
    (!summary && deployment.fetching && task?.kind === "generate" && task.status === "completed");
  const documentError =
    writeDocument.error ?? (task?.kind === "generate" && task.status === "failed" ? task.errorMessage : undefined);
  const autoWrite =
    view === "document" && Boolean(deployment.data) && !summary && !taskRunning && !documentError && canGenerate;
  const requested = useRef(false);
  const { mutate: requestDocument } = writeDocument;
  useEffect(() => {
    if (!autoWrite || requested.current) return;
    requested.current = true;
    requestDocument(undefined);
  }, [autoWrite, requestDocument]);

  async function download() {
    if (!design) return;
    setDownloadError(null);
    try {
      await downloadGeneratedZip(scope, { designId: design.id, storyId: story.storyId });
    } catch (caught) {
      setDownloadError(errorMessage(caught, "Generated ZIP could not be downloaded."));
    }
  }

  if (empty && (!approved || planned.length === 0)) {
    return (
      <>
        <Toolbar actions={toggle}>
          <span className="font-medium text-zinc-900">Development output</span>
        </Toolbar>
        {generating ? (
          <EmptyState busy title="Generating development output…">
            This can take a few minutes. The files appear here when they are ready.
          </EmptyState>
        ) : !approved ? (
          <NeedsApproval onGoTo={onGoTo} />
        ) : (
          <EmptyState
            icon={<Code2 />}
            title="No files were needed"
            error={error}
            action={
              <Button type="button" variant="outline" onClick={() => onGoTo("design")}>
                Go to Solution design
              </Button>
            }
          >
            The approved solution design has no Apex, Lightning web components, flows, or metadata to create.
          </EmptyState>
        )}
      </>
    );
  }

  const hasWaiting = treeFiles.some((item) => item.planned);
  const generateMissing = () =>
    generate.mutate(job?.status === "completed" || (!empty && Boolean(job?.forceRegenerate)));

  const excluded = excludedComponents(artifacts);
  const dirtyIds = dirtyFileIds(drafts, artifacts);
  const problems = deployment.run?.problems ?? [];
  const marks = new Map<string, FileMark>();
  for (const item of artifacts) {
    const mark: FileMark | undefined = dirtyIds.includes(item.id)
      ? "dirty"
      : problems.some((p) => p.artifactId === item.id)
        ? "error"
        : item.action === "reuse"
          ? "reused"
          : excluded.has(componentKey(item))
            ? "excluded"
            : item.action === "propose_change"
              ? "modified"
              : undefined;
    if (mark) marks.set(item.id, mark);
  }
  for (const item of treeFiles) {
    if (item.planned) marks.set(item.id, generating ? "generating" : "planned");
  }

  const savedAt = artifacts
    .map((item) => item.editedAt ?? item.updatedAt)
    .reduce((a, b) => (a > b ? a : b), "");

  const openFile = (id: string) => {
    update.reset();
    include.reset();
    setView("code");
    onSelect(id);
  };

  const saved = normalize(file?.content ?? "");
  const draft = file ? drafts[file.id] : undefined;
  const dirty = Boolean(file && draft?.revision === revisionOf(file));
  const source = dirty && draft ? draft.content : saved;
  const readOnly = !file || completed || file.action === "reuse";
  const isExcluded = file ? excluded.has(componentKey(file)) : false;
  const compared =
    file && compare?.fileId === file.id
      ? compare.versionId === "original"
        ? { label: "Original org version", content: file.originalContent ?? "" }
        : versions
            .filter((v) => v.id === compare.versionId)
            .map((v) => ({ label: `Version ${v.version}`, content: v.content }))[0]
      : undefined;

  const setDraft = (content: string | null) => {
    if (!file) return;
    onDraftsChange((current) => {
      const next = { ...current };
      if (content === null || content === saved) delete next[file.id];
      else next[file.id] = { revision: revisionOf(file), content };
      return next;
    });
  };

  const canSave = dirty && !busy && !update.isPending && Boolean(source.trim());
  async function save() {
    if (!file || !canSave) return;
    try {
      await update.mutateAsync({ artifactId: file.id, content: source });
      setDraft(null);
      showToast({ title: "Changes saved", variant: "success" });
    } catch {
      // Shown above from mutation state.
    }
  }

  const menu = [
    ...(file && view === "code"
      ? [
          ...(file.originalContent
            ? [{ label: "Compare with org version", onSelect: () => setCompare({ fileId: file.id, versionId: "original" }) }]
            : []),
          ...versions.slice(0, 5).map((v) => ({
            label: `Compare with version ${v.version}`,
            onSelect: () => setCompare({ fileId: file.id, versionId: v.id }),
          })),
          ...(file.action !== "reuse"
            ? [
                {
                  label: isExcluded ? "Include in deployment" : "Exclude from deployment",
                  disabled: !canGenerate || include.isPending,
                  onSelect: () => include.mutate({ artifactId: file.id, included: isExcluded }),
                },
              ]
            : []),
          { label: "Download this file", onSelect: () => downloadText(file.fileName, saved) },
        ]
      : []),
    ...(showManifest && manifest && view === "code"
      ? [{ label: "Download package.xml", onSelect: () => downloadText("package.xml", manifest.xml, "application/xml") }]
      : []),
    ...(view === "document" && summary
      ? [
          { label: "Rewrite document", disabled: !canGenerate || taskRunning, onSelect: () => requestDocument(undefined) },
          {
            label: "Download document",
            onSelect: () => downloadText(`${story.storyId}-development-summary.md`, summary.content, "text/markdown"),
          },
        ]
      : []),
    ...(deployment.run && !deployment.showResults
      ? [{ label: "Show deployment status", onSelect: () => deployment.setShowResults(true) }]
      : []),
    { label: "Regenerate code", disabled: !canGenerate, onSelect: () => setConfirmRegenerate(true) },
  ];

  const nothingToShip = manifest
    ? manifest.components.length === 0
    : artifacts.every((item) => item.action === "reuse");

  return (
    <div className="flex min-h-0 flex-1 flex-col md:flex-row">
      {treeOpen ? (
        <FileTree
          files={treeFiles}
          selectedId={showManifest ? MANIFEST_ID : (waitingFile ?? selected)?.id}
          marks={marks}
          onSelect={openFile}
          onCollapse={() => setTreeOpen(false)}
        />
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex min-h-11 shrink-0 flex-wrap items-center justify-between gap-2 px-3 py-1.5 lg:px-4">
          <div className="flex items-center gap-1.5 text-xs text-zinc-500">
            {!treeOpen ? (
              <Button type="button" variant="ghost" size="icon-sm" aria-label="Show file tree" title="Show file tree" onClick={() => setTreeOpen(true)}>
                <List />
              </Button>
            ) : null}
            {generating ? (
              <>
                <Loader2 className="size-3.5 animate-spin text-teal-600" aria-hidden />
                Generating…
              </>
            ) : empty ? (
              <span>Not generated yet</span>
            ) : dirtyIds.length > 0 ? (
              <span className="font-medium text-amber-700">Unsaved changes</span>
            ) : (
              <>
                <Check className="size-3.5" aria-hidden />
                Saved at {formatSavedAt(savedAt)}
              </>
            )}
          </div>
          <div role="group" aria-label="View" className="flex rounded-lg bg-zinc-200/70 p-0.5">
            {(
              [
                ["code", "Code", <Code2 key="i" className="size-4" />],
                ["document", "Document", <FileText key="i" className="size-4" />],
              ] as const
            ).map(([value, label, icon]) => (
              <button
                key={value}
                type="button"
                aria-pressed={view === value}
                disabled={empty && value === "document"}
                title={value === "document" ? "A plain-language rundown of what was built and what to do next." : undefined}
                onClick={() => setView(value)}
                className={cn(
                  "flex items-center gap-1.5 rounded-md px-2.5 py-1 text-sm disabled:opacity-50",
                  view === value ? "bg-white font-medium text-zinc-900 shadow-sm" : "text-zinc-600 hover:text-zinc-900",
                )}
              >
                {icon}
                {label}
                {value === "document" ? (
                  <span aria-hidden className="rounded bg-amber-100 px-1 text-[10px] font-semibold text-amber-800">NEW</span>
                ) : null}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1">
            {empty ? null : <ActionMenu label="Development output actions" icon={<List />} items={menu} />}
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Download package ZIP"
              title="Download package ZIP"
              disabled={!design || nothingToShip || generating}
              onClick={() => void download()}
            >
              <Download />
            </Button>
            {toggle}
          </div>
        </div>

        <Notice className="pt-0 pb-2 lg:px-4">
          {empty ? null : <ErrorAlert error={error ?? deployment.loadError} />}
          {!empty && !generating && incomplete && hasWaiting && !waitingFile ? (
            <Button type="button" size="sm" variant="outline" disabled={!canGenerate} onClick={generateMissing}>
              <RefreshCw />
              Generate missing files
            </Button>
          ) : null}
          {!empty && generating ? (
            <LoadingLine>Generating code. Files appear in the tree as they are ready.</LoadingLine>
          ) : null}
          {!approved ? (
            <p className="text-sm text-amber-700">
              The solution design is being edited. These files come from the previously approved version.
            </p>
          ) : null}
        </Notice>

        <div className="@container flex min-h-0 flex-1 flex-col gap-2 px-3 pb-3 lg:px-4 lg:pb-4">
          {empty || waitingFile ? (
            <div className="flex min-h-[24rem] flex-1 flex-col overflow-hidden rounded-lg border border-zinc-800 bg-[#1e1e1e] text-zinc-200 lg:min-h-0">
              <div className="flex min-h-10 shrink-0 items-center gap-2 border-b border-zinc-700/70 bg-[#252526] px-3 py-1 text-[13px] font-semibold text-zinc-100">
                <ChevronDown className="size-4 shrink-0" aria-hidden />
                <h2 className="truncate" title={waitingFile?.path}>
                  {waitingFile?.name ?? "Development output"}
                </h2>
                <Tag>{generating ? "Generating" : "Planned"}</Tag>
              </div>
              <div className="flex flex-1 justify-center overflow-y-auto p-6">
                <div className="my-auto flex w-full max-w-md flex-col items-center gap-3 text-center">
                  {generating ? (
                    <Loader2 className="size-8 animate-spin text-teal-400" aria-hidden />
                  ) : (
                    <Code2 className="size-8 text-zinc-500" aria-hidden />
                  )}
                  <p role={generating ? "status" : undefined} className="text-base font-semibold text-zinc-100">
                    {generating ? "Generating development output…" : "This code hasn't been generated yet"}
                  </p>
                  <p className="text-sm leading-6 text-zinc-400">
                    {generating
                      ? "AI is writing the files in the tree. This can take a few minutes. Each file opens as soon as it is ready."
                      : "The file tree shows the files planned in the approved solution design."}
                  </p>
                  {waitingFile?.planned ? (
                    <p className="max-h-40 w-full overflow-y-auto rounded-lg bg-zinc-800 px-3 py-2 text-left text-sm leading-6 break-words whitespace-pre-wrap text-zinc-300">
                      <span className="font-medium text-zinc-100">{waitingFile.planned.component.apiName}: </span>
                      {waitingFile.planned.component.rationale}
                    </p>
                  ) : null}
                  {empty && error ? (
                    <div className="w-full rounded-lg bg-white text-left">
                      <ErrorAlert error={error} />
                    </div>
                  ) : null}
                  {generating ? null : (
                    <Button type="button" className={primaryButton} disabled={!canGenerate} onClick={generateMissing}>
                      <Sparkles />
                      {error || incomplete ? "Try again" : "Generate Development Output"}
                    </Button>
                  )}
                </div>
              </div>
            </div>
          ) : view === "document" ? (
            <div className="flex min-h-[24rem] flex-1 flex-col overflow-y-auto rounded-lg border border-zinc-200 lg:min-h-0">
              {writing ? (
                <EmptyState busy title="Writing the summary document…">
                  This usually takes under a minute.
                </EmptyState>
              ) : summary ? (
                <article className="mx-auto w-full max-w-3xl space-y-4 px-5 py-6 lg:px-8">
                  <ErrorAlert error={documentError} />
                  {summary.stale ? (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
                      The files changed after this document was written.
                      <Button type="button" size="sm" variant="outline" className="bg-white" disabled={!canGenerate || taskRunning} onClick={() => requestDocument(undefined)}>
                        <RefreshCw />
                        Rewrite
                      </Button>
                    </div>
                  ) : null}
                  <Markdown source={summary.content.trimStart().startsWith("# ") ? summary.content : `# ${story.title}\n\n${summary.content}`} />
                </article>
              ) : (
                <EmptyState
                  icon={<FileText />}
                  title="No summary document yet"
                  error={documentError}
                  action={
                    <Button type="button" className={primaryButton} disabled={!canGenerate || taskRunning} onClick={() => requestDocument(undefined)}>
                      <Sparkles />
                      {documentError ? "Try again" : "Write document"}
                    </Button>
                  }
                >
                  A plain-language rundown of what was built and what to do next.
                </EmptyState>
              )}
            </div>
          ) : (
            <div className="flex h-[32rem] flex-col gap-2 lg:h-auto lg:min-h-0 lg:flex-1 @3xl:flex-row">
              {showManifest && manifest ? (
                <CodeEditor
                  title={
                    <>
                      <span className="truncate">package.xml</span>
                      <Tag>Manifest · {manifest.components.length} {manifest.components.length === 1 ? "component" : "components"}</Tag>
                    </>
                  }
                  actions={<span className="hidden text-xs text-zinc-400 sm:inline">Built automatically</span>}
                  label="Deployment manifest"
                  value={manifest.xml}
                  language="xml"
                />
              ) : file ? (
                <>
                  <CodeEditor
                    key={file.id}
                    title={
                      <>
                        <h2 className="truncate" title={file.packagePath}>
                          {file.fileName}
                        </h2>
                        <Tag>{isExcluded ? "Excluded" : ACTION_LABELS[file.action]}</Tag>
                        {file.version > 1 ? <Tag>v{file.version}</Tag> : null}
                      </>
                    }
                    actions={
                      dirty ? (
                        <>
                          <Button type="button" size="xs" variant="ghost" className="text-zinc-300 hover:bg-zinc-700 hover:text-white" onClick={() => setDraft(null)}>
                            Discard
                          </Button>
                          <Button type="button" size="xs" className={primaryButton} disabled={!canSave} onClick={() => void save()}>
                            {update.isPending ? "Saving…" : "Save"}
                          </Button>
                        </>
                      ) : (
                        <span className="text-xs text-zinc-400">{readOnly ? "Read-only" : ""}</span>
                      )
                    }
                    label={`Source of ${file.fileName}`}
                    value={source}
                    language={file.language}
                    errorLines={dirty ? [] : problems.flatMap((p) => (p.artifactId === file.id && p.line ? [p.line] : []))}
                    onChange={readOnly || busy ? undefined : setDraft}
                    onSave={() => void save()}
                  />
                  {compared ? (
                    <CodeEditor
                      title={<span className="truncate">{compared.label}</span>}
                      actions={
                        <Button type="button" size="xs" variant="ghost" className="text-zinc-300 hover:bg-zinc-700 hover:text-white" onClick={() => setCompare(null)}>
                          Close
                        </Button>
                      }
                      label={compared.label}
                      value={normalize(compared.content)}
                      language={file.language}
                    />
                  ) : null}
                </>
              ) : detail.error ? (
                <div className="flex-1">
                  <ErrorAlert error={detail.error} />
                </div>
              ) : (
                <LoadingLine>Loading file…</LoadingLine>
              )}
            </div>
          )}
          {view === "code" && file && (file.notes || file.dependencies.length > 0) ? (
            <p
              className="shrink-0 truncate text-xs text-zinc-500"
              title={[file.notes, file.dependencies.length > 0 ? `Depends on: ${file.dependencies.join(", ")}` : ""].filter(Boolean).join("\n")}
            >
              {[file.notes, file.dependencies.length > 0 ? `Depends on: ${file.dependencies.join(", ")}` : ""].filter(Boolean).join(" · ")}
            </p>
          ) : null}
          <DeploymentResults controller={deployment} onOpenFile={openFile} />
        </div>
      </div>

      {confirmRegenerate ? (
        <Modal title="Regenerate code?" onClose={() => setConfirmRegenerate(false)}>
          <p className="text-sm leading-6 text-zinc-600">
            AI writes new versions of these files from the approved design. Current versions are kept for comparison.
          </p>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setConfirmRegenerate(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              className={primaryButton}
              onClick={() => {
                setConfirmRegenerate(false);
                onDraftsChange(() => ({}));
                generate.mutate(true);
              }}
            >
              Regenerate
            </Button>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}

function Tag({ children }: { children: ReactNode }) {
  return (
    <span className="shrink-0 rounded bg-zinc-700/70 px-1.5 py-0.5 text-[11px] font-normal text-zinc-300">{children}</span>
  );
}
