"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  ErrorAlert,
  LoadingLine,
  PanelHeader,
  StatusBadge,
  StringList,
} from "@/components/projects/project-ui";
import {
  isJobRunning,
  useDocumentProcessing,
  useRequirementAnalysis,
  useStartRequirementAnalysis,
} from "@/hooks/use-project-analysis";
import { useToast } from "@/hooks/use-toast";
import type { ProjectScope } from "@/lib/api/project-analysis";
import type { RequirementAnalysisResult, RequirementItem } from "@/lib/api/types";

const REQUIREMENT_SECTIONS: Array<[keyof RequirementAnalysisResult, string]> = [
  ["businessRequirements", "Business requirements"],
  ["functionalRequirements", "Functional requirements"],
  ["nonFunctionalRequirements", "Non-functional requirements"],
  ["businessRules", "Business rules"],
  ["integrations", "Integrations"],
  ["technicalConstraints", "Technical constraints"],
];

function RequirementList({
  title,
  items,
  related,
}: {
  title: string;
  items: RequirementItem[];
  related?: string[];
}) {
  return (
    <section className="space-y-2">
      <h3 className="text-sm font-medium text-zinc-900">{title}</h3>
      {items.length === 0 ? (
        <p className="text-sm text-zinc-500">None identified from the provided materials.</p>
      ) : (
        <ul className="space-y-2">
          {items.map((item, index) => {
            const isRelated = related?.includes(item.id);
            return (
              <li
                key={`${index}-${item.id}`}
                className={`rounded-lg border px-3 py-2 ${
                  isRelated ? "border-teal-300 bg-teal-50/50" : "border-zinc-200"
                }`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-medium text-zinc-900">
                    {item.id}: {item.title}
                  </p>
                  {isRelated ? (
                    <Badge variant="muted" className="bg-teal-100 text-teal-800">
                      Related to this story
                    </Badge>
                  ) : null}
                </div>
                <p className="mt-1 text-sm text-zinc-600">{item.description}</p>
                {item.source ? (
                  <p className="mt-1 text-xs text-zinc-500">Source: {item.source}</p>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export function RequirementAnalysisPanel({
  scope,
  related,
}: {
  scope: ProjectScope;
  related?: string[];
}) {
  const { showToast } = useToast();
  const processingQuery = useDocumentProcessing(scope);
  const analysisQuery = useRequirementAnalysis(scope);
  const startAnalysis = useStartRequirementAnalysis(scope);
  const job = analysisQuery.data?.job;
  const busy = isJobRunning(job?.status) || startAnalysis.isPending;
  const result = job?.status === "completed" ? job.result : null;

  return (
    <div className="space-y-4">
      <PanelHeader
        title="AI requirement analysis"
        description="Uses the project prompt, extracted document text, and Salesforce metadata when available."
      >
        {job ? <StatusBadge status={job.status} /> : null}
        <Button
          type="button"
          disabled={busy || isJobRunning(processingQuery.data?.status)}
          onClick={() =>
            startAnalysis.mutate(undefined, {
              onSuccess: (data) => {
                if (data.job.id === job?.id && data.job.status === "completed") {
                  showToast({
                    title: "Analysis is up to date",
                    description: "Change the project prompt or documents to run it again.",
                    variant: "success",
                  });
                }
              },
            })
          }
        >
          {busy ? "Analyzing…" : "Start analysis"}
        </Button>
      </PanelHeader>

      <ErrorAlert error={analysisQuery.error ?? startAnalysis.error ?? job?.errorMessage} />

      {analysisQuery.isLoading ? <LoadingLine>Loading requirement analysis…</LoadingLine> : null}
      {busy ? (
        <LoadingLine>Analysis is running. This page will update when it finishes.</LoadingLine>
      ) : null}
      {analysisQuery.isSuccess && !job && !busy ? (
        <p className="text-sm text-zinc-500">
          No requirement analysis yet. Start the analysis to extract requirements.
        </p>
      ) : null}

      {result ? (
        <div className="space-y-6 pt-2">
          {REQUIREMENT_SECTIONS.map(([key, title]) => (
            <RequirementList
              key={key}
              title={title}
              items={(result[key] as RequirementItem[] | undefined) ?? []}
              related={related}
            />
          ))}
          <StringList title="User roles" items={result.userRoles ?? []} />
          <StringList title="Missing information" items={result.missingInformation ?? []} />
          <StringList
            title="Clarification questions"
            items={result.clarificationQuestions ?? []}
          />
          <StringList title="Assumptions" items={result.assumptions ?? []} />
        </div>
      ) : null}
    </div>
  );
}
