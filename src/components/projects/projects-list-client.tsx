"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Folder,
  FolderKanban,
  Loader2,
  MoreVertical,
  Plus,
} from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "cn";
import { ProjectDetailsDrawer } from "@/components/projects/project-details-drawer";
import { WorkspaceOnboardingGate } from "@/components/workspace/workspace-onboarding-gate";
import { useDeleteProjectMutation, useProjects } from "@/hooks/use-projects";
import { useToast } from "@/hooks/use-toast";
import { useWorkspaceContext } from "@/hooks/use-workspace-context";
import { ApiClientError } from "@/lib/api-client";
import type { PublicProject } from "@/lib/api/types";

type ProjectCardProps = {
  project: PublicProject;
  menuOpen: boolean;
  onToggleMenu: () => void;
  onViewDetails: () => void;
  onDelete: () => void;
};

function projectOwnerInitial(fullName: string): string {
  const trimmed = fullName.trim();
  return trimmed ? trimmed.charAt(0).toUpperCase() : "?";
}

function projectProgressPercent(status: PublicProject["status"]): number {
  return status === "archived" ? 100 : 0;
}

function ProjectCard({
  project,
  menuOpen,
  onToggleMenu,
  onViewDetails,
  onDelete,
}: ProjectCardProps) {
  const progressPercent = projectProgressPercent(project.status);
  const ownerInitial = projectOwnerInitial(project.createdBy.fullName);

  return (
    <article className="relative flex h-full flex-col rounded-2xl border border-zinc-200 bg-white shadow-sm transition-colors hover:border-teal-300 hover:shadow-md">
      <Link
        href={`/projects/${project.id}`}
        aria-label={`Open project ${project.projectName}`}
        className="flex h-full flex-col px-4 py-4 pr-12"
      >
        <div className="flex items-start gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-amber-50">
            <Folder className="size-5 text-amber-400" aria-hidden />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-[15px] font-semibold text-zinc-800">
              {project.projectName}
            </h2>
            <p className="mt-1 text-xs text-zinc-500">
              {project.documentCount} document
              {project.documentCount === 1 ? "" : "s"}
            </p>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] text-zinc-400">
              {progressPercent}% completed
            </p>
            <div
              className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-zinc-100"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progressPercent}
              aria-label={`${project.projectName} ${progressPercent}% completed`}
            >
              <div
                className="h-full rounded-full bg-emerald-500 transition-[width]"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
          <div
            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-teal-600 text-xs font-semibold text-white"
            title={project.createdBy.fullName}
            aria-label={`Created by ${project.createdBy.fullName}`}
          >
            {ownerInitial}
          </div>
        </div>
      </Link>

      <div className="absolute right-3 top-3">
        <button
          type="button"
          className="rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
          aria-label={`Open actions for ${project.projectName}`}
          aria-expanded={menuOpen}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            onToggleMenu();
          }}
        >
          <MoreVertical className="size-4" />
        </button>
        {menuOpen ? (
          <div
            className="absolute right-0 z-20 mt-1 w-40 overflow-hidden rounded-lg border border-zinc-200 bg-white py-1 shadow-lg"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="block w-full px-3 py-2 text-left text-sm text-zinc-700 hover:bg-zinc-50"
              onClick={onViewDetails}
            >
              View Details
            </button>
            <button
              type="button"
              className="block w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
              onClick={onDelete}
            >
              Delete
            </button>
          </div>
        ) : null}
      </div>
    </article>
  );
}

export function ProjectsListClient() {
  const { authLoading, profile, workspaceId } = useWorkspaceContext();
  const projectsQuery = useProjects(workspaceId);
  const deleteMutation = useDeleteProjectMutation(workspaceId);
  const { showToast } = useToast();
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [detailsProject, setDetailsProject] = useState<PublicProject | null>(
    null,
  );
  const [projectToDelete, setProjectToDelete] = useState<PublicProject | null>(
    null,
  );
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (!listRef.current?.contains(event.target as Node)) {
        setOpenMenuId(null);
      }
    };
    window.addEventListener("mousedown", onPointerDown);
    return () => window.removeEventListener("mousedown", onPointerDown);
  }, []);

  if (authLoading) {
    return (
      <div className="mx-auto w-full max-w-6xl space-y-6">
        <Skeleton className="h-10 w-48" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Skeleton className="h-32 rounded-2xl" />
          <Skeleton className="h-32 rounded-2xl" />
          <Skeleton className="h-32 rounded-2xl" />
        </div>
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

  const projects = projectsQuery.data?.projects ?? [];
  const errorMessage =
    projectsQuery.error instanceof ApiClientError
      ? projectsQuery.error.message
      : projectsQuery.isError
        ? "Unable to load projects"
        : null;
  const liveDetailsProject = detailsProject
    ? (projects.find((item) => item.id === detailsProject.id) ?? detailsProject)
    : null;

  return (
    <div className="mx-auto w-full max-w-1xl" ref={listRef}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
            Projects
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Create and manage workspace projects, source documents, and prompts.
          </p>
        </div>
        <Link
          href="/projects/new"
          className={cn(
            buttonVariants({ size: "lg" }),
            "h-10 bg-teal-600 px-4 text-white hover:bg-teal-700",
          )}
        >
          <Plus className="size-4" />
          Create New Project
        </Link>
      </div>

      {errorMessage ? (
        <Alert variant="destructive" className="mt-6">
          {errorMessage}
        </Alert>
      ) : null}

      {projectsQuery.isLoading ? (
        <div className="mt-8 flex items-center gap-2 text-sm text-zinc-500">
          <Loader2 className="size-4 animate-spin" aria-hidden />
          Loading projects…
        </div>
      ) : null}

      {!projectsQuery.isLoading && !errorMessage && projects.length === 0 ? (
        <div className="mt-10 flex flex-col items-center rounded-2xl border border-dashed border-zinc-300 bg-zinc-50 px-6 py-16 text-center">
          <FolderKanban className="size-10 text-zinc-400" aria-hidden />
          <h2 className="mt-4 text-lg font-semibold text-zinc-900">
            No projects yet
          </h2>
          <p className="mt-1 max-w-md text-sm text-zinc-500">
            Create a project to capture objectives, upload relevant documents,
            and keep work isolated to this workspace.
          </p>
          <Link
            href="/projects/new"
            className={cn(
              buttonVariants({ size: "lg" }),
              "mt-6 h-10 bg-teal-600 px-4 text-white hover:bg-teal-700",
            )}
          >
            <Plus className="size-4" />
            Create Project
          </Link>
        </div>
      ) : null}

      {projects.length > 0 ? (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {projects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              menuOpen={openMenuId === project.id}
              onToggleMenu={() =>
                setOpenMenuId((current) =>
                  current === project.id ? null : project.id,
                )
              }
              onViewDetails={() => {
                setOpenMenuId(null);
                setDetailsProject(project);
              }}
              onDelete={() => {
                setOpenMenuId(null);
                setProjectToDelete(project);
              }}
            />
          ))}
        </div>
      ) : null}

      {liveDetailsProject ? (
        <ProjectDetailsDrawer
          workspaceId={workspaceId}
          project={liveDetailsProject}
          onClose={() => setDetailsProject(null)}
        />
      ) : null}

      {projectToDelete ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl">
            <h2 className="text-lg font-semibold text-zinc-900">
              Delete project
            </h2>
            <p className="mt-2 text-sm text-zinc-600">
              Delete{" "}
              <span className="font-medium">{projectToDelete.projectName}</span>
              ? This removes the project and its documents from this workspace.
            </p>
            {deleteMutation.error instanceof ApiClientError ? (
              <Alert variant="destructive" className="mt-3">
                {deleteMutation.error.message}
              </Alert>
            ) : null}
            <div className="mt-5 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setProjectToDelete(null)}
                disabled={deleteMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                type="button"
                className="bg-red-600 text-white hover:bg-red-700"
                disabled={deleteMutation.isPending}
                onClick={() => {
                  deleteMutation.mutate(projectToDelete.id, {
                    onSuccess: () => {
                      showToast({
                        title: "Project deleted",
                        variant: "success",
                      });
                      setProjectToDelete(null);
                      if (detailsProject?.id === projectToDelete.id) {
                        setDetailsProject(null);
                      }
                    },
                  });
                }}
              >
                {deleteMutation.isPending ? "Deleting…" : "Delete"}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
