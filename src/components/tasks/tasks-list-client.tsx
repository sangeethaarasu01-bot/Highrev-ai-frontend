"use client";

import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import {
  Cloud,
  FileText,
  Filter,
  Loader2,
  MoreVertical,
  Plus,
  Search,
} from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CreateTaskDialog } from "@/components/tasks/create-task-dialog";
import { WorkspaceOnboardingGate } from "@/components/workspace/workspace-onboarding-gate";
import { useDeleteTaskMutation, useTasks } from "@/hooks/use-tasks";
import { useToast } from "@/hooks/use-toast";
import { useWorkspaceContext } from "@/hooks/use-workspace-context";
import { ApiClientError } from "@/lib/api-client";
import type { PublicTask, TaskStatus } from "@/lib/api/types";
import { TASK_STATUS_OPTIONS, taskStatusLabel, userInitial } from "@/lib/tasks";
import { cn } from "cn";

function StatusBadge({ status, label }: { status: TaskStatus; label: string }) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium",
        status === "deployment_package_in_review"
          ? "bg-sky-50 text-sky-700"
          : status === "testing"
            ? "bg-zinc-100 text-zinc-600"
            : "bg-zinc-100 text-zinc-600",
      )}
    >
      {label || taskStatusLabel(status)}
    </span>
  );
}

function TaskActionsMenu({
  open,
  anchorRef,
  onClose,
  onDelete,
}: {
  open: boolean;
  anchorRef: RefObject<HTMLButtonElement | null>;
  onClose: () => void;
  onDelete: () => void;
}) {
  const menuRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState({ top: 0, left: 0 });

  useLayoutEffect(() => {
    if (!open || !anchorRef.current) {
      return;
    }

    const updatePosition = () => {
      const anchorEl = anchorRef.current;
      if (!anchorEl) {
        return;
      }
      const rect = anchorEl.getBoundingClientRect();
      const menuWidth = menuRef.current?.offsetWidth ?? 144;
      const menuHeight = menuRef.current?.offsetHeight ?? 44;
      const gap = 4;
      const openUp = rect.bottom + gap + menuHeight > window.innerHeight - 8;
      const top = openUp ? rect.top - gap - menuHeight : rect.bottom + gap;
      const left = Math.min(
        Math.max(8, rect.right - menuWidth),
        window.innerWidth - menuWidth - 8,
      );
      setCoords({ top, left });
    };

    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [anchorRef, open]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, open]);

  if (!open || typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <>
      <button
        type="button"
        className="fixed inset-0 z-40 cursor-default"
        aria-label="Close task actions"
        onClick={onClose}
      />
      <div
        ref={menuRef}
        role="menu"
        className="fixed z-50 w-36 rounded-lg border border-zinc-200 bg-white p-1 shadow-lg"
        style={{ top: coords.top, left: coords.left }}
      >
        <button
          type="button"
          role="menuitem"
          className="flex w-full rounded-md px-2 py-1.5 text-left text-sm text-red-600 hover:bg-red-50"
          onClick={onDelete}
        >
          Delete
        </button>
      </div>
    </>,
    document.body,
  );
}

function TaskRow({
  task,
  menuOpen,
  onToggleMenu,
  onDelete,
}: {
  task: PublicTask;
  menuOpen: boolean;
  onToggleMenu: () => void;
  onDelete: () => void;
}) {
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  return (
    <tr className="border-t border-zinc-100 bg-white">
      <td className="px-4 py-3.5 align-top">
        <p className="text-sm font-medium text-zinc-800">{task.title}</p>
        {task.organizationName ? (
          <p className="mt-1 flex items-center gap-1 text-xs text-sky-600">
            <Cloud className="size-3.5" aria-hidden />
            {task.organizationName}
          </p>
        ) : null}
      </td>
      <td className="px-4 py-3.5 align-middle">
        <StatusBadge status={task.status} label={task.statusLabel} />
      </td>
      <td className="px-4 py-3.5 align-middle">
        <p className="flex min-w-0 items-center gap-1.5 text-sm text-zinc-500">
          <FileText className="size-3.5 shrink-0 text-zinc-400" aria-hidden />
          <span className="truncate">{task.source}</span>
        </p>
      </td>
      <td className="px-4 py-3.5 align-middle">
        <div className="flex items-center gap-2">
          <span className="flex size-6 items-center justify-center rounded-md bg-teal-600 text-[11px] font-semibold text-white">
            {userInitial(task.updatedBy.fullName)}
          </span>
          <span className="text-sm text-zinc-700">
            {task.updatedBy.fullName}
          </span>
        </div>
      </td>
      <td className="px-2 py-3.5 align-middle">
        <button
          ref={menuButtonRef}
          type="button"
          className="rounded-md p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
          aria-label={`Actions for ${task.title}`}
          aria-expanded={menuOpen}
          aria-haspopup="menu"
          onClick={onToggleMenu}
        >
          <MoreVertical className="size-4" />
        </button>
        <TaskActionsMenu
          open={menuOpen}
          anchorRef={menuButtonRef}
          onClose={onToggleMenu}
          onDelete={onDelete}
        />
      </td>
    </tr>
  );
}

export function TasksListClient() {
  const { showToast } = useToast();
  const { authLoading, workspaceId, profile, salesforceConnectionId } =
    useWorkspaceContext();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<TaskStatus | "all">("all");
  const [filterOpen, setFilterOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [taskToDelete, setTaskToDelete] = useState<PublicTask | null>(null);

  const tasksQuery = useTasks(workspaceId, { search, status });
  const deleteMutation = useDeleteTaskMutation(workspaceId);

  const tasks = tasksQuery.data?.tasks ?? [];
  const errorMessage =
    tasksQuery.error instanceof ApiClientError
      ? tasksQuery.error.message
      : tasksQuery.isError
        ? "Unable to load tasks"
        : null;

  const hasFilters = useMemo(
    () => Boolean(search.trim()) || status !== "all",
    [search, status],
  );

  if (authLoading) {
    return (
      <div className="flex items-center gap-2 text-sm text-zinc-500">
        <Loader2 className="size-4 animate-spin" aria-hidden />
        Loading tasks…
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
    <div className="mx-auto flex h-full min-h-0 w-full max-w-1xl flex-col">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
          Tasks
        </h1>
        <Button
          type="button"
          className="h-9 rounded-lg bg-teal-600 px-3 text-white hover:bg-teal-700"
          onClick={() => setCreateOpen(true)}
        >
          <Plus className="size-4" />
          Create New Task
        </Button>
      </div>

      <div className="mt-5 flex items-center gap-2">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-400" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search tasks..."
            aria-label="Search tasks"
            className="h-10 rounded-lg border-zinc-200 bg-white pl-9"
          />
        </div>
        <div className="relative">
          <button
            type="button"
            className={cn(
              "flex size-10 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-500 hover:bg-zinc-50",
              status !== "all" && "border-teal-300 text-teal-700",
            )}
            aria-label="Filter tasks"
            aria-expanded={filterOpen}
            onClick={() => setFilterOpen((open) => !open)}
          >
            <Filter className="size-4" />
          </button>
          {filterOpen ? (
            <>
              <button
                type="button"
                className="fixed inset-0 z-10 cursor-default"
                aria-label="Close task filters"
                onClick={() => setFilterOpen(false)}
              />
              <div className="absolute left-0 z-20 mt-1 w-64 rounded-lg border border-zinc-200 bg-white p-1 shadow-lg">
                {TASK_STATUS_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    className={cn(
                      "flex w-full rounded-md px-2 py-1.5 text-left text-sm hover:bg-zinc-50",
                      status === option.value
                        ? "bg-teal-50 text-teal-800"
                        : "text-zinc-700",
                    )}
                    onClick={() => {
                      setStatus(option.value);
                      setFilterOpen(false);
                    }}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </>
          ) : null}
        </div>
      </div>

      {errorMessage ? (
        <Alert variant="destructive" className="mt-6">
          {errorMessage}
        </Alert>
      ) : null}

      {tasksQuery.isLoading ? (
        <div className="mt-8 flex items-center gap-2 text-sm text-zinc-500">
          <Loader2 className="size-4 animate-spin" aria-hidden />
          Loading tasks…
        </div>
      ) : null}

      {!tasksQuery.isLoading && !errorMessage && tasks.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-zinc-300 bg-zinc-50 px-6 py-16 text-center">
          <h2 className="text-lg font-semibold text-zinc-900">
            {hasFilters ? "No matching tasks" : "No tasks yet"}
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            {hasFilters
              ? "Try a different search or status filter."
              : "Create a task with a title, prompt, and any relevant documents."}
          </p>
          {!hasFilters ? (
            <Button
              type="button"
              className="mt-6 h-9 rounded-lg bg-teal-600 px-3 text-white hover:bg-teal-700"
              onClick={() => setCreateOpen(true)}
            >
              <Plus className="size-4" />
              Create New Task
            </Button>
          ) : null}
        </div>
      ) : null}

      {tasks.length > 0 ? (
        <div className="mt-5 min-h-0 flex-1 overflow-hidden rounded-xl border border-zinc-200">
          <div className="h-full overflow-auto">
            <table className="min-w-full border-collapse">
              <thead className="sticky top-0 bg-zinc-50">
                <tr className="text-left text-xs font-medium text-zinc-500">
                  <th className="px-4 py-3 font-medium">Tasks</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Source</th>
                  <th className="px-4 py-3 font-medium">Last updated by</th>
                  <th className="px-2 py-3">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    menuOpen={openMenuId === task.id}
                    onToggleMenu={() =>
                      setOpenMenuId((current) =>
                        current === task.id ? null : task.id,
                      )
                    }
                    onDelete={() => {
                      setOpenMenuId(null);
                      setTaskToDelete(task);
                    }}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {createOpen ? (
        <CreateTaskDialog
          workspaceId={workspaceId}
          salesforceConnectionId={salesforceConnectionId}
          onClose={() => setCreateOpen(false)}
        />
      ) : null}

      {taskToDelete ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl">
            <h2 className="text-lg font-semibold text-zinc-900">Delete task</h2>
            <p className="mt-2 text-sm text-zinc-600">
              Delete <span className="font-medium">{taskToDelete.title}</span>?
              This removes the task and its documents from this workspace.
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
                onClick={() => setTaskToDelete(null)}
                disabled={deleteMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                type="button"
                className="bg-red-600 text-white hover:bg-red-700"
                disabled={deleteMutation.isPending}
                onClick={() => {
                  deleteMutation.mutate(taskToDelete.id, {
                    onSuccess: () => {
                      showToast({ title: "Task deleted", variant: "success" });
                      setTaskToDelete(null);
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
