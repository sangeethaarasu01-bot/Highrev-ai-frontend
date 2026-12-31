"use client";

import { useEffect, useId, useRef, useState } from "react";
import { X } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ProjectDocumentUpload } from "@/components/projects/project-document-upload";
import { useCreateTaskMutation } from "@/hooks/use-tasks";
import { useToast } from "@/hooks/use-toast";
import { ApiClientError } from "@/lib/api-client";
import type { SelectedProjectFile } from "@/lib/project-files";
import { TASK_PROMPT_MAX_LENGTH, TASK_TITLE_MAX_LENGTH } from "@/lib/tasks";

type CreateTaskDialogProps = {
  workspaceId: string;
  salesforceConnectionId: string | null;
  onClose: () => void;
};

export function CreateTaskDialog({
  workspaceId,
  salesforceConnectionId,
  onClose,
}: CreateTaskDialogProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const { showToast } = useToast();
  const create = useCreateTaskMutation(workspaceId);
  const [title, setTitle] = useState("");
  const [prompt, setPrompt] = useState("");
  const [documents, setDocuments] = useState<SelectedProjectFile[]>([]);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [validation, setValidation] = useState<string | null>(null);

  const canSubmit = title.trim().length > 0 && prompt.trim().length > 0 && !create.isPending;

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const target = dialogRef.current?.querySelector<HTMLElement>("input, textarea");
    (target ?? dialogRef.current)?.focus();
    return () => previous?.focus();
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !create.isPending) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [create.isPending, onClose]);

  const submitError =
    validation ??
    (create.error instanceof ApiClientError
      ? create.error.message
      : create.error
        ? "Unable to create task"
        : null);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-zinc-900/40"
        onClick={() => {
          if (!create.isPending) onClose();
        }}
        aria-hidden
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="relative flex max-h-[90vh] w-full max-w-xl flex-col rounded-2xl bg-white text-zinc-900 shadow-xl outline-none"
      >
        <header className="flex items-center justify-between gap-3 px-6 py-5">
          <h2 id={titleId} className="text-xl font-semibold tracking-tight">
            Create new task
          </h2>
          <button
            type="button"
            className="rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
            aria-label="Close"
            onClick={onClose}
            disabled={create.isPending}
          >
            <X className="size-5" />
          </button>
        </header>

        <form
          className="flex min-h-0 flex-1 flex-col"
          onSubmit={(event) => {
            event.preventDefault();
            if (!title.trim()) {
              setValidation("Task title is required");
              return;
            }
            if (!prompt.trim()) {
              setValidation("Task prompt is required");
              return;
            }
            setValidation(null);
            setUploadProgress(documents.length > 0 ? 0 : null);
            create.mutate(
              {
                title: title.trim(),
                prompt: prompt.trim(),
                documents: documents.map((item) => item.file),
                salesforceConnectionId,
                onUploadProgress: setUploadProgress,
              },
              {
                onSuccess: ({ task }) => {
                  setUploadProgress(null);
                  showToast({ title: `${task.title} added`, variant: "success" });
                  onClose();
                },
                onError: () => {
                  setUploadProgress(null);
                },
              },
            );
          }}
        >
          <div className="space-y-5 overflow-y-auto px-6 pb-6">
            {submitError ? <Alert variant="destructive">{submitError}</Alert> : null}

            <div className="space-y-2">
              <Label htmlFor="task-title" className="text-[15px] font-semibold text-zinc-800">
                Task title
              </Label>
              <Input
                id="task-title"
                value={title}
                maxLength={TASK_TITLE_MAX_LENGTH}
                disabled={create.isPending}
                onChange={(event) => setTitle(event.target.value)}
                className="h-11 rounded-md border-zinc-300 focus-visible:border-teal-600 focus-visible:ring-teal-600/20"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="task-prompt" className="text-[15px] font-semibold text-zinc-800">
                Task prompt
              </Label>
              <textarea
                id="task-prompt"
                rows={5}
                value={prompt}
                maxLength={TASK_PROMPT_MAX_LENGTH}
                disabled={create.isPending}
                onChange={(event) => setPrompt(event.target.value)}
                className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20 disabled:opacity-60"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="task-documents" className="text-[15px] font-semibold text-zinc-800">
                Relevant documents
              </Label>
              <ProjectDocumentUpload
                files={documents}
                onChange={setDocuments}
                disabled={create.isPending}
                uploadProgress={uploadProgress}
                inputId="task-documents"
                actionLabel="Add Files"
                showConstraints={false}
                emptyMessage={null}
              />
            </div>
          </div>

          <footer className="flex justify-end gap-2 border-t border-zinc-100 px-6 py-4">
            <Button
              type="button"
              variant="outline"
              className="h-9 rounded-lg px-4"
              onClick={onClose}
              disabled={create.isPending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="h-9 rounded-lg bg-teal-600 px-4 text-white hover:bg-teal-700"
              disabled={!canSubmit}
            >
              {create.isPending ? "Adding…" : "Add Task"}
            </Button>
          </footer>
        </form>
      </div>
    </div>
  );
}
