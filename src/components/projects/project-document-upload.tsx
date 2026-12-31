"use client";

import { useRef, useState, type DragEvent } from "react";
import { CloudUpload, FileText, X } from "lucide-react";
import { cn } from "cn";
import { formatFileSize } from "@/lib/format";
import {
  PROJECT_ACCEPT,
  PROJECT_MAX_DOCUMENTS,
  selectProjectFiles,
  type SelectedProjectFile,
} from "@/lib/project-files";

type ProjectDocumentUploadProps = {
  files: SelectedProjectFile[];
  onChange: (files: SelectedProjectFile[]) => void;
  error?: string;
  disabled?: boolean;
  uploadProgress?: number | null;
  inputId?: string;
  actionLabel?: string;
  showConstraints?: boolean;
  emptyMessage?: string | null;
};

export function ProjectDocumentUpload({
  files,
  onChange,
  error,
  disabled = false,
  uploadProgress = null,
  inputId = "project-documents",
  actionLabel = "Upload Files",
  showConstraints = true,
  emptyMessage = "No documents selected yet.",
}: ProjectDocumentUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [selectionError, setSelectionError] = useState<string | null>(null);

  const applyIncomingFiles = (incoming: File[]) => {
    const result = selectProjectFiles(incoming, files);
    if (result.accepted.length > 0) {
      onChange([...files, ...result.accepted]);
    }
    setSelectionError(result.errors[0] ?? null);
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (disabled) {
      return;
    }
    applyIncomingFiles(Array.from(event.dataTransfer.files));
  };

  return (
    <div className="space-y-3">
      <div
        role="button"
        tabIndex={0}
        onClick={() => {
          if (!disabled) {
            inputRef.current?.click();
          }
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(event) => {
          event.preventDefault();
          if (!disabled) {
            setIsDragging(true);
          }
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={onDrop}
        className={cn(
          "flex min-h-40 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-4 py-8 text-center transition-colors",
          isDragging
            ? "border-teal-500 bg-teal-50"
            : "border-zinc-300 bg-zinc-50/60 hover:border-teal-400 hover:bg-teal-50/40",
          disabled && "cursor-not-allowed opacity-60",
        )}
      >
        <CloudUpload className="size-8 text-zinc-400" aria-hidden />
        <p className="mt-3 text-sm text-zinc-600">
          Drag and drop or{" "}
          <span className="font-medium text-teal-700 underline underline-offset-2">
            {actionLabel}
          </span>
        </p>
        {showConstraints ? (
          <p className="mt-1 text-xs text-zinc-500">
            PDF, DOC, DOCX, or TXT · up to {PROJECT_MAX_DOCUMENTS} files
          </p>
        ) : null}
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          className="sr-only"
          multiple
          accept={PROJECT_ACCEPT}
          disabled={disabled}
          onChange={(event) => {
            applyIncomingFiles(Array.from(event.target.files ?? []));
            event.target.value = "";
          }}
        />
      </div>

      {files.length === 0 ? (
        emptyMessage ? <p className="text-sm text-zinc-500">{emptyMessage}</p> : null
      ) : (
        <ul className="space-y-2">
          {files.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-3 rounded-lg border border-zinc-200 bg-white px-3 py-2"
            >
              <div className="flex min-w-0 items-center gap-2">
                <FileText className="size-4 shrink-0 text-teal-700" aria-hidden />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-zinc-900">
                    {item.file.name}
                  </p>
                  <p className="text-xs text-zinc-500">{formatFileSize(item.file.size)}</p>
                </div>
              </div>
              <button
                type="button"
                className="rounded-md p-1 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800"
                onClick={() => onChange(files.filter((file) => file.id !== item.id))}
                disabled={disabled}
                aria-label={`Remove ${item.file.name}`}
              >
                <X className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {uploadProgress !== null ? (
        <div className="space-y-1">
          <div className="h-1.5 overflow-hidden rounded-full bg-zinc-200">
            <div
              className="h-full rounded-full bg-teal-600 transition-[width]"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
          <p className="text-xs text-zinc-500">Uploading {uploadProgress}%</p>
        </div>
      ) : null}

      {selectionError || error ? (
        <p className="text-sm text-destructive">{selectionError ?? error}</p>
      ) : null}
    </div>
  );
}
