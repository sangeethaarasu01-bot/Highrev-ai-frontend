"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ApiClientError } from "@/lib/api-client";
import { useCreateWorkspaceMutation } from "@/hooks/use-workspaces";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "cn";

const setupSchema = z.object({
  name: z.string().trim().min(2, "Workspace name must be at least 2 characters").max(120),
  description: z.string().trim().max(500).optional(),
});

type SetupForm = z.infer<typeof setupSchema>;

const fieldClassName = "h-11 border-zinc-200 bg-white";

type WorkspaceSetupClientProps = {
  title?: string;
  description?: string;
  className?: string;
  /** Renders only fields + action (for embedding in settings General card). */
  embedded?: boolean;
  showDescription?: boolean;
  submitLabel?: string;
  submitButtonClassName?: string;
};

export function WorkspaceSetupClient({
  title = "Create your workspace",
  description = "Set up a workspace for your team before connecting Salesforce and exploring metadata.",
  className,
  embedded = false,
  showDescription = true,
  submitLabel,
  submitButtonClassName,
}: WorkspaceSetupClientProps) {
  const createMutation = useCreateWorkspaceMutation();
  const form = useForm<SetupForm>({
    resolver: zodResolver(setupSchema),
    defaultValues: { name: "", description: "" },
  });

  const errorMessage =
    createMutation.error instanceof ApiClientError
      ? createMutation.error.message
      : createMutation.error
        ? "Unable to create workspace"
        : null;

  const formBody = (
    <>
      {errorMessage ? (
        <Alert variant="destructive" className={embedded ? "mt-4" : "mt-4"}>
          {errorMessage}
        </Alert>
      ) : null}

      <form
        className={cn(embedded ? "mt-6" : "mt-6 space-y-4")}
        onSubmit={form.handleSubmit((values) =>
          createMutation.mutate({
            name: values.name,
            description: values.description?.trim() || undefined,
          }),
        )}
      >
        <div className="space-y-2">
          <Label
            htmlFor="workspace-setup-name"
            className={embedded ? "text-zinc-700" : undefined}
          >
            {embedded ? "Name" : "Workspace name"}
          </Label>
          <Input
            id="workspace-setup-name"
            placeholder="Acme RevOps"
            className={cn(fieldClassName, embedded && "w-full")}
            {...form.register("name")}
          />
          {form.formState.errors.name?.message ? (
            <p className="text-sm text-destructive">{form.formState.errors.name.message}</p>
          ) : null}
        </div>

        {showDescription ? (
          <div className="mt-4 space-y-2">
            <Label htmlFor="workspace-setup-description">Description (optional)</Label>
            <textarea
              id="workspace-setup-description"
              rows={3}
              placeholder="What this workspace is for"
              className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm shadow-sm outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-ring"
              {...form.register("description")}
            />
            {form.formState.errors.description?.message ? (
              <p className="text-sm text-destructive">
                {form.formState.errors.description.message}
              </p>
            ) : null}
          </div>
        ) : null}

        <div className={cn(embedded ? "mt-8 flex justify-end" : "mt-4")}>
          <Button
            type="submit"
            className={
              submitButtonClassName ??
              (embedded
                ? "h-10 rounded-lg bg-teal-200/90 px-5 text-sm font-medium text-teal-950 hover:bg-teal-300/90"
                : "w-full bg-teal-200/80 text-teal-950 hover:bg-teal-300/90")
            }
            disabled={createMutation.isPending}
          >
            {createMutation.isPending
              ? embedded
                ? "Saving…"
                : "Creating…"
              : (submitLabel ?? (embedded ? "Save Changes" : "Create workspace"))}
          </Button>
        </div>
      </form>
    </>
  );

  if (embedded) {
    return <div className={className}>{formBody}</div>;
  }

  return (
    <div
      className={cn(
        "mx-auto w-full max-w-lg rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm",
        className,
      )}
    >
      <div className="space-y-1">
        <h2 className="text-xl font-semibold tracking-tight text-zinc-900">{title}</h2>
        <p className="text-sm text-zinc-500">{description}</p>
      </div>
      {formBody}
    </div>
  );
}