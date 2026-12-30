"use client";

import { CreateProjectForm } from "@/components/projects/create-project-form";
import { Skeleton } from "@/components/ui/skeleton";
import { WorkspaceOnboardingGate } from "@/components/workspace/workspace-onboarding-gate";
import { useWorkspaceContext } from "@/hooks/use-workspace-context";

export default function CreateProjectPage() {
  const { authLoading, profile, workspaceId } = useWorkspaceContext();

  if (authLoading) {
    return (
      <div className="mx-auto w-full max-w-5xl">
        <div className="flex items-center justify-between gap-3">
          <Skeleton className="h-8 w-56" />
          <div className="flex gap-2">
            <Skeleton className="h-9 w-20 rounded-full" />
            <Skeleton className="h-9 w-52 rounded-full" />
          </div>
        </div>
        <Skeleton className="mt-6 h-96 w-full rounded-2xl" />
      </div>
    );
  }

  if (!workspaceId || (profile?.workspaces.length ?? 0) === 0) {
    return (
      <div className="mx-auto w-full max-w-lg">
        <WorkspaceOnboardingGate />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl">
      <CreateProjectForm workspaceId={workspaceId} />
    </div>
  );
}
