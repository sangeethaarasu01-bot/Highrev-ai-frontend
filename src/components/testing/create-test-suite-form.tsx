"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ProjectDocumentUpload } from "@/components/projects/project-document-upload";
import { useCreateTestSuiteMutation } from "@/hooks/use-test-suites";
import { useToast } from "@/hooks/use-toast";
import { ApiClientError } from "@/lib/api-client";
import type { SelectedProjectFile } from "@/lib/project-files";
import {
  TEST_SUITE_NAME_MAX_LENGTH,
  TEST_SUITE_PROMPT_MAX_LENGTH,
} from "@/lib/test-suites";

const fieldClassName =
  "h-11 rounded-lg border-zinc-200 bg-white text-sm placeholder:text-zinc-400";

type CreateTestSuiteFormProps = {
  workspaceId: string;
};

export function CreateTestSuiteForm({ workspaceId }: CreateTestSuiteFormProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const createMutation = useCreateTestSuiteMutation(workspaceId);
  const [name, setName] = useState("");
  const [prompt, setPrompt] = useState("");
  const [documents, setDocuments] = useState<SelectedProjectFile[]>([]);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [validation, setValidation] = useState<string | null>(null);

  const canContinue = name.trim().length > 0 && prompt.trim().length > 0;

  const submitError =
    validation ??
    (createMutation.error instanceof ApiClientError
      ? createMutation.error.message
      : createMutation.error
        ? "Unable to create test suite"
        : null);

  return (
    <form
      className="space-y-6"
      onSubmit={(event) => {
        event.preventDefault();
        if (!name.trim()) {
          setValidation("Test suite title is required");
          return;
        }
        if (!prompt.trim()) {
          setValidation("Prompt for creating test scenarios is required");
          return;
        }
        setValidation(null);
        setUploadProgress(documents.length > 0 ? 0 : null);
        createMutation.mutate(
          {
            name: name.trim(),
            prompt: prompt.trim(),
            documents: documents.map((item) => item.file),
            onUploadProgress: setUploadProgress,
          },
          {
            onSuccess: ({ testSuite }) => {
              setUploadProgress(null);
              showToast({
                title: `${testSuite.name} created`,
                description: "Generate test scenarios next.",
                variant: "success",
              });
              router.push(`/testing/${testSuite.id}/generate`);
            },
            onError: () => {
              setUploadProgress(null);
            },
          },
        );
      }}
    >
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-semibold tracking-tight text-zinc-900">
          Create test suite
        </h1>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            className="h-9 rounded-full px-4"
            disabled={createMutation.isPending}
            onClick={() => router.push("/testing")}
          >
            Close
          </Button>
          <Button
            type="submit"
            className="h-9 rounded-full bg-teal-600 px-4 text-white hover:bg-teal-700"
            disabled={!canContinue || createMutation.isPending}
          >
            {createMutation.isPending
              ? "Creating…"
              : "Next: Generate Test Scenarios"}
          </Button>
        </div>
      </header>

      {submitError ? <Alert variant="destructive">{submitError}</Alert> : null}

      <div className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="test-suite-title" className="text-sm font-medium text-zinc-800">
            Test suite title
          </Label>
          <Input
            id="test-suite-title"
            value={name}
            maxLength={TEST_SUITE_NAME_MAX_LENGTH}
            placeholder="e.g. Payroll module end-to-end regression"
            className={fieldClassName}
            disabled={createMutation.isPending}
            onChange={(event) => setName(event.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label
            htmlFor="test-suite-prompt"
            className="text-sm font-medium text-zinc-800"
          >
            Prompt for creating test scenarios
          </Label>
          <textarea
            id="test-suite-prompt"
            rows={6}
            value={prompt}
            maxLength={TEST_SUITE_PROMPT_MAX_LENGTH}
            placeholder="e.g. Create test scenarios for the payroll module. Cover salary calculations, tax deductions, and payslip generation. Include successful flows, validation errors, and edge cases."
            className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm shadow-xs outline-none placeholder:text-zinc-400 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={createMutation.isPending}
            onChange={(event) => setPrompt(event.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label
            htmlFor="test-suite-documents"
            className="text-sm font-medium text-zinc-800"
          >
            Upload relevant documents{" "}
            <span className="font-normal text-zinc-500">(Optional)</span>
          </Label>
          <ProjectDocumentUpload
            files={documents}
            onChange={setDocuments}
            disabled={createMutation.isPending}
            uploadProgress={uploadProgress}
            inputId="test-suite-documents"
            actionLabel="Upload Files"
            showConstraints={false}
            emptyMessage={null}
          />
        </div>
      </div>
    </form>
  );
}
