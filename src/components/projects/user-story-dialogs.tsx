"use client";

import { useRef, useState } from "react";
import { FileText, Upload, X } from "lucide-react";
import {
  ErrorAlert,
  Field,
  Modal,
  primaryButton,
  StringList,
  TextArea,
} from "@/components/projects/project-ui";
import {
  toStoryDraft,
  toStoryInput,
  UserStoryFields,
  validateStory,
} from "@/components/projects/user-story-fields";
import { Button } from "@/components/ui/button";
import {
  useAddProjectDocumentsMutation,
  useRemoveProjectDocumentMutation,
  useUpdateProjectMutation,
} from "@/hooks/use-projects";
import { useCreateUserStory, useUpdateUserStory } from "@/hooks/use-project-analysis";
import { useToast } from "@/hooks/use-toast";
import type { ProjectScope } from "@/lib/api/project-analysis";
import type { PublicProject, PublicUserStory } from "@/lib/api/types";
import { formatFileSize } from "@/lib/format";
import {
  PROJECT_ACCEPT,
  PROJECT_MAX_DOCUMENTS,
  PROJECT_PROMPT_MAX_LENGTH,
  selectProjectFiles,
} from "@/lib/project-files";

export function AddUserStoryDialog({
  scope,
  features,
  onClose,
}: {
  scope: ProjectScope;
  features: string[];
  onClose: () => void;
}) {
  const { showToast } = useToast();
  const create = useCreateUserStory(scope);
  const [draft, setDraft] = useState(() => toStoryDraft());
  const [validation, setValidation] = useState<string | null>(null);

  return (
    <Modal title="Add User Story" wide onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          const input = toStoryInput(draft);
          const problem = validateStory(input);
          setValidation(problem);
          if (problem) return;
          create.mutate(input, {
            onSuccess: ({ story }) => {
              showToast({ title: `${story.storyId} added`, variant: "success" });
              onClose();
            },
          });
        }}
      >
        <UserStoryFields draft={draft} onChange={setDraft} features={features} />
        <ErrorAlert error={validation ?? create.error} />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" className={primaryButton} disabled={create.isPending}>
            {create.isPending ? "Adding…" : "Add story"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function EditUserStoryDialog({
  scope,
  story,
  feature,
  features,
  hasDesign,
  onClose,
}: {
  scope: ProjectScope;
  story: PublicUserStory;
  feature: string;
  features: string[];
  hasDesign: boolean;
  onClose: () => void;
}) {
  const { showToast } = useToast();
  const update = useUpdateUserStory(scope);
  const [initial] = useState(() => toStoryDraft(story, feature));
  const [draft, setDraft] = useState(initial);
  const [validation, setValidation] = useState<string | null>(null);
  const dirty = JSON.stringify(toStoryInput(draft)) !== JSON.stringify(toStoryInput(initial));

  return (
    <Modal title={`User story ${story.storyId}`} wide onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          const input = toStoryInput(draft);
          const problem = validateStory(input);
          setValidation(problem);
          if (problem) return;
          update.mutate(
            { storyId: story.id, input },
            {
              onSuccess: () => {
                showToast({ title: "Changes saved", variant: "success" });
                onClose();
              },
            },
          );
        }}
      >
        {hasDesign ? (
          <p className="text-sm text-zinc-600">
            Regenerate the solution design after saving to include your changes.
          </p>
        ) : null}
        <UserStoryFields draft={draft} onChange={setDraft} features={features} />
        <StringList title="Related requirements" items={story.relatedRequirements} hideEmpty />
        <StringList title="Dependencies" items={story.dependencies} hideEmpty />
        <StringList title="Salesforce components" items={story.salesforceComponents} hideEmpty />
        <StringList title="Assumptions" items={story.assumptions} hideEmpty />
        <ErrorAlert error={validation ?? update.error} />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" className={primaryButton} disabled={!dirty || update.isPending}>
            {update.isPending ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function UpdateUserStoriesDialog({
  scope,
  project,
  onStart,
  onClose,
}: {
  scope: ProjectScope;
  project: PublicProject;
  onStart: () => void;
  onClose: () => void;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [prompt, setPrompt] = useState(project.projectPrompt);
  const [fileError, setFileError] = useState<string | null>(null);
  const updateProject = useUpdateProjectMutation(scope.workspaceId, scope.projectId);
  const addDocuments = useAddProjectDocumentsMutation(scope.workspaceId);
  const removeDocument = useRemoveProjectDocumentMutation(scope.workspaceId);
  const pending = updateProject.isPending || addDocuments.isPending || removeDocument.isPending;

  function upload(files: File[]) {
    const existing = new Set(project.documents.map((item) => item.originalName.toLowerCase()));
    const fresh = files.filter((file) => !existing.has(file.name.toLowerCase()));
    const { accepted, errors } = selectProjectFiles(fresh, []);
    if (fresh.length < files.length) {
      errors.unshift("That document is already attached to this project.");
    }
    if (project.documents.length + accepted.length > PROJECT_MAX_DOCUMENTS) {
      setFileError(`You can upload at most ${PROJECT_MAX_DOCUMENTS} documents.`);
      return;
    }
    setFileError(errors[0] ?? null);
    if (accepted.length > 0) {
      addDocuments.mutate({ projectId: project.id, documents: accepted.map((item) => item.file) });
    }
  }

  async function submit() {
    const next = prompt.trim();
    if (next !== project.projectPrompt) {
      try {
        await updateProject.mutateAsync({ projectPrompt: next });
      } catch {
        return;
      }
    }
    onStart();
    onClose();
  }

  return (
    <Modal title="Update User Stories" wide onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <p className="text-sm text-zinc-600">
          AI analyzes the project again and regenerates the user stories. Approved stories and
          stories you added manually are kept. Other generated stories are replaced.
        </p>
        <Field id="update-stories-prompt" label="Project prompt">
          <TextArea
            id="update-stories-prompt"
            rows={7}
            maxLength={PROJECT_PROMPT_MAX_LENGTH}
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
          />
        </Field>

        <section className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-medium">Documents</h3>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={pending}
              onClick={() => fileInput.current?.click()}
            >
              <Upload />
              {addDocuments.isPending ? "Uploading…" : "Upload"}
            </Button>
            <input
              ref={fileInput}
              type="file"
              multiple
              hidden
              accept={PROJECT_ACCEPT}
              onChange={(event) => {
                upload(Array.from(event.target.files ?? []));
                event.target.value = "";
              }}
            />
          </div>
          {project.documents.length === 0 ? (
            <p className="text-sm text-zinc-500">No documents attached.</p>
          ) : (
            <ul className="space-y-1">
              {project.documents.map((document) => (
                <li
                  key={document.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-zinc-200 px-3 py-1.5 text-sm"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <FileText className="size-4 shrink-0 text-teal-700" aria-hidden />
                    <span className="truncate">{document.originalName}</span>
                    <span className="shrink-0 text-xs text-zinc-500">
                      {formatFileSize(document.fileSize)}
                    </span>
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    aria-label={`Remove ${document.originalName}`}
                    disabled={pending}
                    onClick={() =>
                      removeDocument.mutate({ projectId: project.id, documentId: document.id })
                    }
                  >
                    <X />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <ErrorAlert
          error={fileError ?? updateProject.error ?? addDocuments.error ?? removeDocument.error}
        />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" className={primaryButton} disabled={pending || !prompt.trim()}>
            Regenerate user stories
          </Button>
        </div>
      </form>
    </Modal>
  );
}
