"use client";

import { useEffect, useRef } from "react";
import { Download, FileText } from "lucide-react";
import {
  ContinueButton,
  ErrorAlert,
  PanelHeader,
  StatusBadge,
} from "@/components/projects/project-ui";
import { Button } from "@/components/ui/button";
import {
  errorMessage,
  isJobRunning,
  useDocumentProcessing,
  useStartDocumentProcessing,
} from "@/hooks/use-project-analysis";
import { useToast } from "@/hooks/use-toast";
import type { ProjectScope } from "@/lib/api/project-analysis";
import { downloadProjectDocument } from "@/lib/api/projects";
import type { PublicProject, PublicProjectDocument } from "@/lib/api/types";
import { formatFileSize } from "@/lib/format";

export function ProjectDocumentsPanel({
  scope,
  project,
  onContinue,
}: {
  scope: ProjectScope;
  project: PublicProject;
  onContinue: () => void;
}) {
  const { showToast } = useToast();
  const processingQuery = useDocumentProcessing(scope);
  const startProcessing = useStartDocumentProcessing(scope);
  const processing = processingQuery.data;
  const busy = isJobRunning(processing?.status) || startProcessing.isPending;
  const autoStarted = useRef(false);
  const { mutate } = startProcessing;

  const hasUnprocessed =
    processing !== undefined &&
    project.documents.some(
      (document) => !processing.documents.some((item) => item.documentId === document.id),
    );

  useEffect(() => {
    if (hasUnprocessed && !autoStarted.current) {
      autoStarted.current = true;
      mutate();
    }
  }, [hasUnprocessed, mutate]);

  async function download(document: PublicProjectDocument) {
    try {
      await downloadProjectDocument({
        ...scope,
        documentId: document.id,
        originalName: document.originalName,
      });
    } catch (error) {
      showToast({
        title: "Unable to download document",
        description: errorMessage(error),
        variant: "error",
      });
    }
  }

  return (
    <div className="space-y-4">
      <PanelHeader
        title="Document processing"
        description="Original files are kept. Text extraction status is shown below."
      >
        {processing ? <StatusBadge status={processing.status} /> : null}
        <Button
          type="button"
          variant="outline"
          disabled={busy || project.documents.length === 0}
          onClick={() => mutate()}
        >
          {busy ? "Processing…" : "Process documents"}
        </Button>
      </PanelHeader>

      <ErrorAlert error={processingQuery.error ?? startProcessing.error} />

      {project.documents.length === 0 ? (
        <p className="text-sm text-zinc-500">
          No documents were uploaded. You can still analyze the project prompt.
        </p>
      ) : (
        <ul className="space-y-2">
          {project.documents.map((document) => {
            const extraction = processing?.documents.find(
              (item) => item.documentId === document.id,
            );
            return (
              <li
                key={document.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-zinc-200 px-3 py-2"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <FileText className="size-4 shrink-0 text-teal-700" aria-hidden />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-zinc-900">
                      {document.originalName}
                    </p>
                    <p className="text-xs text-zinc-500">
                      {formatFileSize(document.fileSize)}
                      {extraction?.status === "completed"
                        ? ` · ${extraction.charCount} characters`
                        : ""}
                    </p>
                    {extraction?.errorMessage ? (
                      <p className="mt-1 text-xs text-destructive">{extraction.errorMessage}</p>
                    ) : null}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {extraction ? <StatusBadge status={extraction.status} /> : null}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void download(document)}
                  >
                    <Download className="size-3.5" />
                    Download
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <ContinueButton disabled={busy} onClick={onContinue}>
        Continue to requirement analysis
      </ContinueButton>
    </div>
  );
}
