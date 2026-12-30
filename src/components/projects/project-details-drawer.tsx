"use client";

import { useEffect, useRef, useState, type DragEvent } from "react";
import { CloudUpload, FileText, Loader2, X } from "lucide-react";
import { cn } from "cn";
import { Alert } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import {
  useAddProjectDocumentsMutation,
  useProject,
  useRemoveProjectDocumentMutation,
} from "@/hooks/use-projects";
import { ApiClientError } from "@/lib/api-client";
import { formatFileSize } from "@/lib/format";
import {
  PROJECT_ACCEPT,
  PROJECT_MAX_DOCUMENTS,
  selectProjectFiles,
} from "@/lib/project-files";
import type { PublicProject } from "@/lib/api/types";

type ProjectDetailsDrawerProps = {
  workspaceId: string;
  project: PublicProject;
  onClose: () => void;
};

export function ProjectDetailsDrawer({
  workspaceId,
  project,
  onClose,
}: ProjectDetailsDrawerProps) {
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);

  const projectQuery = useProject(workspaceId, project.id);
  const addDocuments = useAddProjectDocumentsMutation(workspaceId);
  const removeDocument = useRemoveProjectDocumentMutation(workspaceId);
  const details = projectQuery.data?.project ?? project;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const mutationError =
    addDocuments.error instanceof ApiClientError
      ? addDocuments.error.message
      : removeDocument.error instanceof ApiClientError
        ? removeDocument.error.message
        : null;

  const applyIncomingFiles = (incoming: File[]) => {
    const remainingSlots = Math.max(0, PROJECT_MAX_DOCUMENTS - details.documents.length);
    const existingNames = new Set(
      details.documents.map((document) => document.originalName.toLowerCase()),
    );
    const uniqueIncoming = incoming.filter(
      (file) => !existingNames.has(file.name.toLowerCase()),
    );
    const result = selectProjectFiles(uniqueIncoming.slice(0, remainingSlots), []);
    const extraErrors = [...result.errors];
    if (uniqueIncoming.length < incoming.length) {
      extraErrors.unshift("That document is already attached to this project.");
    }
    if (incoming.length > remainingSlots) {
      extraErrors.push(`You can upload at most ${PROJECT_MAX_DOCUMENTS} documents.`);
    }
    setFileError(extraErrors[0] ?? null);
    if (result.accepted.length === 0) {
      return;
    }
    setUploadProgress(0);
    addDocuments.mutate(
      {
        projectId: details.id,
        documents: result.accepted.map((item) => item.file),
        onUploadProgress: setUploadProgress,
      },
      {
        onSuccess: () => {
          setUploadProgress(null);
          showToast({
            title: "Document uploaded",
            variant: "success",
          });
        },
        onError: () => setUploadProgress(null),
      },
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label="Close project details"
        className="absolute inset-0 bg-zinc-900/50"
        onClick={onClose}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-details-title"
        className="relative flex h-full w-full max-w-[420px] flex-col bg-white shadow-2xl"
      >
        <header className="flex items-center justify-between border-b border-zinc-100 px-6 py-4">
          <h2 id="project-details-title" className="text-lg font-semibold text-zinc-900">
            Project details
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
            aria-label="Close"
          >
            <X className="size-5" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {projectQuery.isError ? (
            <Alert variant="destructive" className="mb-4">
              {projectQuery.error instanceof ApiClientError
                ? projectQuery.error.message
                : "Unable to load project details"}
            </Alert>
          ) : null}
          {mutationError ? (
            <Alert variant="destructive" className="mb-4">
              {mutationError}
            </Alert>
          ) : null}

          <div className="space-y-2">
            <Label htmlFor="project-details-name" className="text-sm font-medium text-zinc-800">
              Project name
            </Label>
            <Input
              id="project-details-name"
              value={details.projectName}
              readOnly
              className="h-11 rounded-lg border-zinc-200 bg-white text-sm text-zinc-800 shadow-none"
            />
          </div>

          <div className="mt-6 space-y-2">
            <Label className="text-sm font-medium text-zinc-800">Project Files</Label>
            <div
              role="button"
              tabIndex={0}
              onClick={() => {
                if (!addDocuments.isPending) {
                  fileInputRef.current?.click();
                }
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              onDragOver={(event: DragEvent<HTMLDivElement>) => {
                event.preventDefault();
                if (!addDocuments.isPending) {
                  setIsDragging(true);
                }
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(event: DragEvent<HTMLDivElement>) => {
                event.preventDefault();
                setIsDragging(false);
                if (!addDocuments.isPending) {
                  applyIncomingFiles(Array.from(event.dataTransfer.files));
                }
              }}
              className={cn(
                "flex min-h-[132px] cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-4 py-8 text-center transition-colors",
                isDragging
                  ? "border-teal-500 bg-teal-50"
                  : "border-zinc-300 bg-white hover:border-teal-400",
                addDocuments.isPending && "cursor-not-allowed opacity-60",
              )}
            >
              {addDocuments.isPending ? (
                <Loader2 className="size-7 animate-spin text-zinc-400" aria-hidden />
              ) : (
                <CloudUpload className="size-7 text-zinc-400" strokeWidth={1.5} aria-hidden />
              )}
              <p className="mt-3 text-sm text-zinc-400">
                Drag and drop or{" "}
                <span className="font-medium text-teal-600 underline underline-offset-2">
                  Upload Files
                </span>
              </p>
              <input
                ref={fileInputRef}
                type="file"
                className="sr-only"
                multiple
                accept={PROJECT_ACCEPT}
                disabled={addDocuments.isPending}
                onChange={(event) => {
                  applyIncomingFiles(Array.from(event.target.files ?? []));
                  event.target.value = "";
                }}
              />
            </div>

            {uploadProgress !== null ? (
              <p className="text-xs text-zinc-500">Uploading {uploadProgress}%</p>
            ) : null}
            {fileError ? <p className="text-sm text-destructive">{fileError}</p> : null}

            {details.documents.length > 0 ? (
              <ul className="space-y-1 pt-2">
                {details.documents.map((document) => (
                  <li
                    key={document.id}
                    className="flex items-center justify-between gap-2 py-1 text-sm text-zinc-700"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <FileText className="size-4 shrink-0 text-sky-500" aria-hidden />
                      <span className="truncate">
                        {document.originalName}{" "}
                        <span className="text-zinc-400">
                          ({formatFileSize(document.fileSize)})
                        </span>
                      </span>
                    </div>
                    <button
                      type="button"
                      className="rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
                      aria-label={`Remove ${document.originalName}`}
                      disabled={removeDocument.isPending}
                      onClick={() => {
                        removeDocument.mutate(
                          {
                            projectId: details.id,
                            documentId: document.id,
                          },
                          {
                            onSuccess: () => {
                              showToast({
                                title: "Document removed",
                                variant: "success",
                              });
                            },
                          },
                        );
                      }}
                    >
                      <X className="size-4" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          <div className="mt-6 space-y-2">
            <Label
              htmlFor="project-details-description"
              className="text-sm font-medium text-zinc-800"
            >
              Project description
            </Label>
            <textarea
              id="project-details-description"
              readOnly
              rows={9}
              value={details.projectPrompt}
              className="min-h-[180px] w-full resize-y rounded-lg border border-zinc-200 bg-white px-3 py-2.5 text-sm leading-6 text-zinc-700 shadow-none outline-none"
            />
          </div>
        </div>
      </aside>
    </div>
  );
}
