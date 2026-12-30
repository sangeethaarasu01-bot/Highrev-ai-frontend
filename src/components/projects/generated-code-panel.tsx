"use client";

import { useState } from "react";
import {
  ErrorAlert,
  Field,
  fieldClass,
  LoadingLine,
  PanelHeader,
  ReviewActions,
  StatusBadge,
  TextArea,
  useSyncedDraft,
} from "@/components/projects/project-ui";
import { Button } from "@/components/ui/button";
import {
  useCodeGenerationJob,
  useGenerateCode,
  useGeneratedArtifact,
  useGeneratedArtifacts,
  useReviewGeneratedArtifact,
  useUpdateGeneratedArtifact,
} from "@/hooks/use-code-generation";
import {
  errorMessage,
  isJobRunning,
  useTechnicalDesigns,
  type ReviewDecision,
} from "@/hooks/use-project-analysis";
import { useToast } from "@/hooks/use-toast";
import { downloadGeneratedZip } from "@/lib/api/code-generation";
import type { ProjectScope } from "@/lib/api/project-analysis";
import type {
  PublicGeneratedArtifact,
  PublicGeneratedArtifactVersion,
  PublicUserStory,
} from "@/lib/api/types";

export function GeneratedCodePanel({
  scope,
  story,
}: {
  scope: ProjectScope;
  story: PublicUserStory;
}) {
  const designsQuery = useTechnicalDesigns(scope);
  const design = designsQuery.data?.designs.find((item) => item.userStoryId === story.id);
  const jobQuery = useCodeGenerationJob(scope, design?.id ?? null);
  const artifactsQuery = useGeneratedArtifacts(scope);
  const generate = useGenerateCode(scope, design?.id ?? null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const job = jobQuery.data?.job;
  const artifacts = (artifactsQuery.data?.artifacts ?? []).filter(
    (item) => item.userStoryId === story.id,
  );
  const summary = artifacts.find((item) => item.id === selectedId) ?? artifacts[0];
  const detailQuery = useGeneratedArtifact(scope, summary?.id ?? null);
  const busy = isJobRunning(job?.status) || generate.isPending;
  const approved = design?.status === "approved";
  const downloadable = artifacts.some((item) => item.action !== "reuse");

  async function download() {
    if (!design) return;
    setDownloadError(null);
    try {
      await downloadGeneratedZip(scope, { designId: design.id, storyId: story.storyId });
    } catch (error) {
      setDownloadError(errorMessage(error, "Generated ZIP could not be downloaded."));
    }
  }

  return (
    <div className="space-y-4">
      <PanelHeader
        title="Generated Salesforce code"
        description="Only approved technical designs are generated. Files stay in review until you approve them. Nothing is deployed."
      >
        {job ? <StatusBadge status={job.status} /> : null}
        <Button
          type="button"
          variant={artifacts.length > 0 ? "outline" : "default"}
          disabled={busy || !approved}
          onClick={() => generate.mutate(artifacts.length > 0)}
        >
          {busy ? "Generating…" : artifacts.length > 0 ? "Regenerate" : "Generate code"}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={!downloadable || !design}
          onClick={() => void download()}
        >
          Download ZIP
        </Button>
      </PanelHeader>

      {!approved && !designsQuery.isLoading ? (
        <p className="text-sm text-zinc-500">
          Approve the technical design before generating Salesforce artifacts.
        </p>
      ) : null}

      <ErrorAlert
        error={
          generate.error ??
          downloadError ??
          artifactsQuery.error ??
          jobQuery.error ??
          job?.errorMessage
        }
      />

      {artifactsQuery.isLoading ? <LoadingLine>Loading generated files…</LoadingLine> : null}
      {busy ? <LoadingLine>Generating code. This can take a few minutes.</LoadingLine> : null}

      {artifacts.length === 0 ? (
        approved && !busy && artifactsQuery.isSuccess ? (
          <p className="text-sm text-zinc-500">
            No generated files yet. Generation creates Apex, LWC, Flow, and metadata only when
            the approved design requires them.
          </p>
        ) : null
      ) : (
        <div className="grid gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
          <ul className="space-y-2">
            {artifacts.map((artifact) => (
              <li key={artifact.id}>
                <button
                  type="button"
                  aria-pressed={summary?.id === artifact.id}
                  onClick={() => setSelectedId(artifact.id)}
                  className={`w-full rounded-lg border px-3 py-2 text-left ${
                    summary?.id === artifact.id
                      ? "border-teal-600 bg-teal-50"
                      : "border-zinc-200 bg-white hover:bg-zinc-50"
                  }`}
                >
                  <p className="truncate text-sm font-medium text-zinc-900">{artifact.fileName}</p>
                  <p className="mt-1 text-xs text-zinc-500">
                    {artifact.kind.replaceAll("_", " ")} · {artifact.action.replaceAll("_", " ")} ·
                    v{artifact.version}
                  </p>
                </button>
              </li>
            ))}
          </ul>

          {detailQuery.data ? (
            <ArtifactDetail
              key={detailQuery.data.artifact.id}
              scope={scope}
              artifact={detailQuery.data.artifact}
              versions={detailQuery.data.versions}
              busy={busy}
            />
          ) : detailQuery.error ? (
            <ErrorAlert error={detailQuery.error} />
          ) : (
            <LoadingLine>Loading file…</LoadingLine>
          )}
        </div>
      )}
    </div>
  );
}

function ArtifactDetail({
  scope,
  artifact,
  versions,
  busy,
}: {
  scope: ProjectScope;
  artifact: PublicGeneratedArtifact;
  versions: PublicGeneratedArtifactVersion[];
  busy: boolean;
}) {
  const { showToast } = useToast();
  const update = useUpdateGeneratedArtifact(scope);
  const review = useReviewGeneratedArtifact(scope);
  const saved = artifact.content ?? "";
  const [source, setSource] = useSyncedDraft(saved, `${artifact.version}:${artifact.editedAt ?? ""}`);
  const [compareVersion, setCompareVersion] = useState("");
  const compared = versions.find((item) => item.id === compareVersion);
  const readOnly = artifact.action === "reuse";
  const dirty = source !== saved;

  async function save() {
    review.reset();
    try {
      await update.mutateAsync({ artifactId: artifact.id, content: source });
      return true;
    } catch {
      return false;
    }
  }

  async function decide(decision: ReviewDecision) {
    update.reset();
    try {
      await review.mutateAsync({ artifactId: artifact.id, decision });
      showToast({
        title: decision === "approve" ? "File approved" : "File rejected",
        variant: "success",
      });
    } catch {
      // Shown below from mutation state.
    }
  }

  return (
    <div className="min-w-0 space-y-4 rounded-xl border border-zinc-200 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <StatusBadge status={artifact.status} />
        <p className="text-xs break-all text-zinc-500">
          {artifact.packagePath} · {artifact.action.replaceAll("_", " ")}
        </p>
      </div>
      {artifact.notes ? <p className="text-sm text-zinc-600">{artifact.notes}</p> : null}
      {artifact.dependencies.length > 0 ? (
        <p className="text-xs text-zinc-500">Dependencies: {artifact.dependencies.join(", ")}</p>
      ) : null}

      <Field id="generated-source" label="Source">
        <TextArea
          id="generated-source"
          rows={18}
          spellCheck={false}
          className="bg-zinc-50 font-mono text-xs"
          value={source}
          readOnly={readOnly}
          onChange={(event) => setSource(event.target.value)}
        />
      </Field>

      {artifact.originalContent ? (
        <section className="space-y-2">
          <h3 className="text-sm font-medium text-zinc-900">Original org version</h3>
          <pre className="max-h-48 overflow-auto rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-xs">
            {artifact.originalContent}
          </pre>
        </section>
      ) : null}

      {versions.length > 0 ? (
        <Field id="artifact-version" label="Compare previous version">
          <select
            id="artifact-version"
            className={fieldClass}
            value={compareVersion}
            onChange={(event) => setCompareVersion(event.target.value)}
          >
            <option value="">Current only</option>
            {versions.map((item) => (
              <option key={item.id} value={item.id}>
                Version {item.version} ({item.status})
              </option>
            ))}
          </select>
          {compared ? (
            <pre className="max-h-48 overflow-auto rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-xs">
              {compared.content}
            </pre>
          ) : null}
        </Field>
      ) : null}

      <ErrorAlert error={update.error ?? review.error} />

      <ReviewActions
        status={artifact.status}
        noun="file"
        dirty={dirty}
        pending={busy || update.isPending || review.isPending || (dirty && !source.trim())}
        onSave={
          readOnly
            ? undefined
            : async () => {
                if (await save()) showToast({ title: "Changes saved", variant: "success" });
              }
        }
        onApprove={async () => {
          if (!dirty || (await save())) await decide("approve");
        }}
        onReject={() => void decide("reject")}
      />
    </div>
  );
}
