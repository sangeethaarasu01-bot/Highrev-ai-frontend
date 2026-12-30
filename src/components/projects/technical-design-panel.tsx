"use client";

import { useState } from "react";
import {
  ContinueButton,
  ErrorAlert,
  Field,
  LoadingLine,
  PanelHeader,
  ReviewActions,
  StatusBadge,
  StringList,
  TextArea,
  useSyncedDraft,
} from "@/components/projects/project-ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  isJobRunning,
  useGenerateTechnicalDesign,
  useReviewTechnicalDesign,
  useTechnicalDesignJob,
  useTechnicalDesigns,
  useUpdateTechnicalDesign,
  type ReviewDecision,
} from "@/hooks/use-project-analysis";
import { useToast } from "@/hooks/use-toast";
import type { ProjectScope } from "@/lib/api/project-analysis";
import type {
  PublicTechnicalDesign,
  PublicUserStory,
  SalesforceComponentMapping,
} from "@/lib/api/types";
import { splitLines } from "@/lib/user-stories";

function ComponentList({ title, items }: { title: string; items: SalesforceComponentMapping[] }) {
  return (
    <section className="space-y-2">
      <h3 className="text-sm font-medium text-zinc-900">{title}</h3>
      {items.length === 0 ? (
        <p className="text-sm text-zinc-500">None.</p>
      ) : (
        <ul className="space-y-2">
          {items.map((item, index) => (
            <li key={`${index}-${item.apiName}`} className="rounded-lg border border-zinc-200 px-3 py-2">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-medium break-all text-zinc-900">
                  {item.parentObjectApiName ? `${item.parentObjectApiName}.` : ""}
                  {item.apiName}
                </p>
                <Badge variant="muted">{item.componentType.replaceAll("_", " ")}</Badge>
                <Badge variant={item.existence === "existing" ? "success" : "warning"}>
                  {item.existence}
                  {item.reusable ? " · reusable" : ""}
                </Badge>
              </div>
              <p className="mt-1 text-sm text-zinc-600">{item.rationale}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function TechnicalDesignPanel({
  scope,
  story,
  onContinue,
}: {
  scope: ProjectScope;
  story: PublicUserStory;
  onContinue: () => void;
}) {
  const jobQuery = useTechnicalDesignJob(scope, story.id);
  const designsQuery = useTechnicalDesigns(scope);
  const generate = useGenerateTechnicalDesign(scope, story.id);

  const job = jobQuery.data?.job;
  const design = designsQuery.data?.designs.find((item) => item.userStoryId === story.id);
  const busy = isJobRunning(job?.status) || generate.isPending;
  const approved = story.status === "approved";

  return (
    <div className="space-y-4">
      <PanelHeader
        title="Salesforce technical design"
        description="Plans are generated only for approved stories. Designs stay in review until you approve them."
      >
        {job ? <StatusBadge status={job.status} /> : null}
        {!design ? (
          <Button type="button" disabled={busy || !approved} onClick={() => generate.mutate(undefined)}>
            {busy ? "Generating…" : "Generate technical design"}
          </Button>
        ) : null}
      </PanelHeader>

      {!approved ? (
        <p className="text-sm text-zinc-500">
          Approve this user story before generating a technical design.
        </p>
      ) : null}

      <ErrorAlert
        error={generate.error ?? designsQuery.error ?? jobQuery.error ?? job?.errorMessage}
      />

      {designsQuery.isLoading ? <LoadingLine>Loading technical design…</LoadingLine> : null}
      {busy ? (
        <LoadingLine>Generating the technical design. This can take a few minutes.</LoadingLine>
      ) : null}

      {design ? (
        <DesignDetail
          key={design.id}
          scope={scope}
          design={design}
          busy={busy}
          canRegenerate={approved}
          onRegenerate={() => generate.mutate(design.id)}
        />
      ) : approved && !busy && designsQuery.isSuccess ? (
        <p className="text-sm text-zinc-500">
          No technical design yet. Generation uses this story, the requirement analysis, and
          Salesforce metadata when available.
        </p>
      ) : null}

      {design?.status === "approved" ? (
        <ContinueButton onClick={onContinue}>Continue to generated code</ContinueButton>
      ) : null}
    </div>
  );
}

function DesignDetail({
  scope,
  design,
  busy,
  canRegenerate,
  onRegenerate,
}: {
  scope: ProjectScope;
  design: PublicTechnicalDesign;
  busy: boolean;
  canRegenerate: boolean;
  onRegenerate: () => void;
}) {
  const { showToast } = useToast();
  const update = useUpdateTechnicalDesign(scope);
  const review = useReviewTechnicalDesign(scope);
  const { result } = design;
  const approach = result.implementationApproach;
  const missing = result.missingInformation;

  const initial = {
    summary: approach.summary,
    what: approach.whatNeedsToBeImplemented,
    dependencies: approach.dependencies.join("\n"),
    sequence: approach.executionSequence.join("\n"),
    assumptions: result.assumptions.join("\n"),
  };
  const [draft, setDraft] = useSyncedDraft(initial, `${design.version}:${design.editedAt ?? ""}`);
  const [validation, setValidation] = useState<string | null>(null);
  const dirty = (Object.keys(initial) as Array<keyof typeof initial>).some(
    (key) => draft[key] !== initial[key],
  );

  async function save() {
    if (!draft.summary.trim() || !draft.what.trim()) {
      setValidation("Implementation approach and what needs to be implemented are required.");
      return false;
    }
    setValidation(null);
    review.reset();
    try {
      await update.mutateAsync({
        designId: design.id,
        input: {
          implementationSummary: draft.summary.trim(),
          whatNeedsToBeImplemented: draft.what.trim(),
          dependencies: splitLines(draft.dependencies),
          executionSequence: splitLines(draft.sequence),
          assumptions: splitLines(draft.assumptions),
        },
      });
      return true;
    } catch {
      return false;
    }
  }

  async function decide(decision: ReviewDecision) {
    update.reset();
    try {
      await review.mutateAsync({ designId: design.id, decision });
      showToast({
        title: decision === "approve" ? "Technical design approved" : "Technical design rejected",
        variant: "success",
      });
    } catch {
      // Shown below from mutation state.
    }
  }

  const editor = (key: keyof typeof initial, label: string, rows: number) => (
    <Field id={`td-${key}`} label={label}>
      <TextArea
        id={`td-${key}`}
        rows={rows}
        value={draft[key]}
        onChange={(event) => setDraft({ ...draft, [key]: event.target.value })}
      />
    </Field>
  );

  return (
    <div className="space-y-5 rounded-xl border border-zinc-200 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <StatusBadge status={design.status} />
        <p className="text-xs text-zinc-500">
          {design.storyId} · version {design.version}
          {design.modelId ? ` · ${design.modelId}` : ""}
        </p>
      </div>

      <p className="text-sm text-zinc-700">{result.storyDescription}</p>

      <ComponentList
        title="Existing / reusable components"
        items={result.components.filter((item) => item.existence === "existing")}
      />
      <ComponentList
        title="Proposed new components"
        items={result.components.filter((item) => item.existence === "proposed")}
      />
      <StringList title="Reusable inventory matches" items={result.reusableComponents} />
      <StringList title="Inventory corrections" items={result.inventoryCorrections} />

      {editor("summary", "Implementation approach", 4)}
      {editor("what", "What needs to be implemented", 4)}
      <StringList title="Why each component is required" items={approach.whyEachComponentIsRequired} />
      {editor("dependencies", "Dependencies (one per line)", 3)}
      {editor("sequence", "Execution sequence (one per line)", 4)}
      <StringList title="Technical considerations" items={approach.technicalConsiderations} />
      <StringList title="Security considerations" items={approach.securityConsiderations} />
      <StringList
        title="Governor-limit considerations"
        items={approach.governorLimitConsiderations}
      />
      <StringList title="Potential risks" items={approach.potentialRisks} />

      <section className="space-y-2">
        <h3 className="text-sm font-medium text-zinc-900">Acceptance criteria mapping</h3>
        <ul className="space-y-2">
          {result.acceptanceCriteriaMappings.map((item, index) => (
            <li key={`${index}-${item.criterion}`} className="rounded-lg border border-zinc-200 px-3 py-2">
              <p className="text-sm font-medium text-zinc-900">{item.criterion}</p>
              <p className="mt-1 text-sm text-zinc-600">{item.technicalImplementation}</p>
              <p className="mt-1 text-xs text-zinc-500">Validate: {item.validationApproach}</p>
              {item.unmappedReason ? (
                <p className="mt-1 text-xs text-destructive">{item.unmappedReason}</p>
              ) : null}
            </li>
          ))}
        </ul>
      </section>

      <StringList title="Missing Salesforce fields" items={missing.missingSalesforceFields} />
      <StringList title="Unclear business rules" items={missing.unclearBusinessRules} />
      <StringList title="Missing permissions" items={missing.missingPermissions} />
      <StringList
        title="Unclear automation conditions"
        items={missing.unclearAutomationConditions}
      />
      <StringList title="Ambiguous requirements" items={missing.ambiguousRequirements} />
      {editor("assumptions", "Assumptions (one per line)", 3)}

      <ErrorAlert error={validation ?? update.error ?? review.error} />

      <ReviewActions
        status={design.status}
        noun="design"
        dirty={dirty}
        pending={busy || update.isPending || review.isPending}
        onSave={async () => {
          if (await save()) showToast({ title: "Changes saved", variant: "success" });
        }}
        onApprove={async () => {
          if (!dirty || (await save())) await decide("approve");
        }}
        onReject={() => void decide("reject")}
      >
        <Button
          type="button"
          variant="outline"
          disabled={busy || !canRegenerate}
          onClick={onRegenerate}
        >
          Regenerate
        </Button>
      </ReviewActions>
    </div>
  );
}
