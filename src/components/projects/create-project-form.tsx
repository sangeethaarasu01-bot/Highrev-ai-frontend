"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ApiClientError } from "@/lib/api-client";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ProjectDocumentUpload } from "@/components/projects/project-document-upload";
import { useCreateProjectMutation } from "@/hooks/use-projects";
import { useToast } from "@/hooks/use-toast";
import {
  PROJECT_NAME_MAX_LENGTH,
  PROJECT_PROMPT_MAX_LENGTH,
  type SelectedProjectFile,
} from "@/lib/project-files";

const createProjectFormSchema = z.object({
  projectName: z
    .string()
    .trim()
    .min(1, "Project name is required")
    .max(PROJECT_NAME_MAX_LENGTH, `Project name must be ${PROJECT_NAME_MAX_LENGTH} characters or fewer`),
  projectPrompt: z
    .string()
    .trim()
    .min(1, "Project prompt is required")
    .max(
      PROJECT_PROMPT_MAX_LENGTH,
      `Project prompt must be ${PROJECT_PROMPT_MAX_LENGTH} characters or fewer`,
    ),
});

type CreateProjectFormValues = z.infer<typeof createProjectFormSchema>;

const fieldClassName =
  "h-11 rounded-lg border-zinc-200 bg-white text-sm placeholder:text-zinc-400";

type CreateProjectFormProps = {
  workspaceId: string;
};

export function CreateProjectForm({ workspaceId }: CreateProjectFormProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const createMutation = useCreateProjectMutation(workspaceId);
  const [documents, setDocuments] = useState<SelectedProjectFile[]>([]);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);

  const form = useForm<CreateProjectFormValues>({
    resolver: zodResolver(createProjectFormSchema),
    defaultValues: { projectName: "", projectPrompt: "" },
  });
  const projectName = form.watch("projectName");
  const canContinue = projectName.trim().length > 0;

  const submitError =
    createMutation.error instanceof ApiClientError
      ? createMutation.error.message
      : createMutation.error
        ? "Unable to create project"
        : null;

  return (
    <form
      className="space-y-6"
      onSubmit={form.handleSubmit((values) => {
        setUploadProgress(documents.length > 0 ? 0 : null);
        createMutation.mutate(
          {
            projectName: values.projectName,
            projectPrompt: values.projectPrompt,
            documents: documents.map((item) => item.file),
            onUploadProgress: setUploadProgress,
          },
          {
            onSuccess: (data) => {
              setUploadProgress(null);
              showToast({
                title: "Project created",
                description: "Document processing and requirement analysis are next.",
                variant: "success",
              });
              if (data.project?.id) {
                router.push(`/projects/${data.project.id}`);
              }
            },
            onError: () => {
              setUploadProgress(null);
            },
          },
        );
      })}
    >
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-semibold tracking-tight text-zinc-900">
          Create New Project
        </h1>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            className="h-9 rounded-full px-4"
            disabled={createMutation.isPending}
            onClick={() => router.push("/projects")}
          >
            Close
          </Button>
          <Button
            type="submit"
            className="h-9 rounded-full bg-teal-600 px-4 text-white hover:bg-teal-700"
            disabled={!canContinue || createMutation.isPending}
          >
            {createMutation.isPending ? "Creating…" : "Next: Confirm User Stories"}
          </Button>
        </div>
      </header>

      {submitError ? <Alert variant="destructive">{submitError}</Alert> : null}

      <div className="space-y-6 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <div className="space-y-2">
          <Label htmlFor="project-name">Project Name</Label>
          <Input
            id="project-name"
            maxLength={PROJECT_NAME_MAX_LENGTH}
            placeholder="Give your project a name"
            className={fieldClassName}
            disabled={createMutation.isPending}
            {...form.register("projectName")}
          />
          {form.formState.errors.projectName?.message ? (
            <p className="text-sm text-destructive">
              {form.formState.errors.projectName.message}
            </p>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="project-documents">Upload Relevant Documents</Label>
          <ProjectDocumentUpload
            files={documents}
            onChange={setDocuments}
            disabled={createMutation.isPending}
            uploadProgress={uploadProgress}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="project-prompt">Project Prompt</Label>
          <textarea
            id="project-prompt"
            rows={7}
            maxLength={PROJECT_PROMPT_MAX_LENGTH}
            placeholder="Describe the project objectives, business requirements, scope, expected outcomes, and any important technical constraints..."
            className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm shadow-xs outline-none placeholder:text-zinc-400 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={createMutation.isPending}
            {...form.register("projectPrompt")}
          />
          {form.formState.errors.projectPrompt?.message ? (
            <p className="text-sm text-destructive">
              {form.formState.errors.projectPrompt.message}
            </p>
          ) : null}
        </div>
      </div>
    </form>
  );
}
