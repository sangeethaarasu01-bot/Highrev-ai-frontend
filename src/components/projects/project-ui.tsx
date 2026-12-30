"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
  type TextareaHTMLAttributes,
} from "react";
import Link from "next/link";
import { cn } from "cn";
import { ArrowLeft, ChevronRight, Loader2, X } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { WorkspaceOnboardingGate } from "@/components/workspace/workspace-onboarding-gate";
import { errorMessage } from "@/hooks/use-project-analysis";
import { useProject } from "@/hooks/use-projects";
import { useWorkspaceContext } from "@/hooks/use-workspace-context";
import type { ProjectScope } from "@/lib/api/project-analysis";
import type { PublicProject } from "@/lib/api/types";
import { statusLabel, statusTone, type StatusTone } from "@/lib/user-stories";

export const primaryButton = "bg-teal-600 text-white hover:bg-teal-700";
export const fieldClass =
  "w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus-visible:border-teal-500 focus-visible:ring-2 focus-visible:ring-teal-500/20 disabled:opacity-60";

/** Local edit state that resets whenever the saved revision changes. */
export function useSyncedDraft<T>(initial: T, revision: string) {
  const [state, setState] = useState({ revision, draft: initial });
  if (state.revision !== revision) {
    setState({ revision, draft: initial });
  }
  const setDraft = (draft: T) => setState({ revision, draft });
  return [state.revision === revision ? state.draft : initial, setDraft] as const;
}

export function StatusPill({
  tone,
  children,
}: {
  tone: StatusTone;
  children: ReactNode;
}) {
  return (
    <Badge
      variant={tone === "info" ? "muted" : tone}
      className={cn(
        "rounded-full border-transparent px-2.5 whitespace-nowrap",
        tone === "info" && "bg-sky-50 text-sky-800",
      )}
    >
      {children}
    </Badge>
  );
}

export function StatusBadge({ status }: { status: string }) {
  return <StatusPill tone={statusTone(status)}>{statusLabel(status)}</StatusPill>;
}

export function ErrorAlert({ error }: { error: unknown }) {
  if (!error) return null;
  return (
    <Alert variant="destructive">
      {typeof error === "string" ? error : errorMessage(error)}
    </Alert>
  );
}

export function LoadingLine({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="flex items-center gap-2 text-sm text-zinc-500">
      <Loader2 className="size-4 animate-spin text-teal-600" aria-hidden />
      {children}
    </p>
  );
}

export function PanelHeader({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 className="text-lg font-semibold text-zinc-900">{title}</h2>
        <p className="mt-1 text-sm text-zinc-500">{description}</p>
      </div>
      {children ? <div className="flex flex-wrap items-center gap-2">{children}</div> : null}
    </div>
  );
}

export function ContinueButton({
  children,
  onClick,
  disabled,
}: {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex justify-end pt-2">
      <Button type="button" className={primaryButton} disabled={disabled} onClick={onClick}>
        {children}
      </Button>
    </div>
  );
}

export function ReviewActions({
  status,
  noun,
  dirty,
  pending,
  onSave,
  onApprove,
  onReject,
  children,
}: {
  status: string;
  noun?: string;
  dirty: boolean;
  pending: boolean;
  onSave?: () => void;
  onApprove: () => void;
  onReject: () => void;
  children?: ReactNode;
}) {
  const suffix = noun ? ` ${noun}` : "";
  return (
    <div className="flex flex-wrap gap-2">
      {onSave ? (
        <Button type="button" variant="outline" disabled={pending || !dirty} onClick={onSave}>
          Save edits
        </Button>
      ) : null}
      <Button
        type="button"
        className={primaryButton}
        disabled={pending || (status === "approved" && !dirty)}
        onClick={onApprove}
      >
        {dirty && onSave ? `Save and approve${suffix}` : `Approve${suffix}`}
      </Button>
      <Button
        type="button"
        variant="destructive"
        disabled={pending || status === "rejected"}
        onClick={onReject}
      >
        Reject{suffix}
      </Button>
      {children}
    </div>
  );
}

export function StringList({
  title,
  items,
  hideEmpty,
}: {
  title: string;
  items: string[];
  hideEmpty?: boolean;
}) {
  if (hideEmpty && items.length === 0) return null;
  return (
    <section className="space-y-2">
      <h3 className="text-sm font-medium text-zinc-900">{title}</h3>
      {items.length === 0 ? (
        <p className="text-sm text-zinc-500">None identified from the provided materials.</p>
      ) : (
        <ul className="list-disc space-y-1 pl-5 text-sm text-zinc-700">
          {items.map((item, index) => (
            <li key={`${index}-${item}`}>{item}</li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function Field({
  id,
  label,
  children,
}: {
  id: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="block text-zinc-900">
        {label}
      </Label>
      {children}
    </div>
  );
}

export function TextArea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(fieldClass, className)} {...props} />;
}

export function Breadcrumb({
  trail,
  children,
}: {
  trail: Array<{ href: string; label: string }>;
  children: ReactNode;
}) {
  return (
    <nav aria-label="Breadcrumb" className="flex min-w-0 flex-wrap items-center gap-2">
      {trail.map((item) => (
        <span key={item.href} className="flex min-w-0 items-center gap-2">
          <Link
            href={item.href}
            className="max-w-56 truncate text-sm text-zinc-500 hover:text-zinc-900"
          >
            {item.label}
          </Link>
          <ChevronRight className="size-3.5 shrink-0 text-zinc-400" aria-hidden />
        </span>
      ))}
      {children}
    </nav>
  );
}

type MenuItem = {
  label: string;
  onSelect: () => void;
  disabled?: boolean;
  destructive?: boolean;
};

export function ActionMenu({
  label,
  icon,
  items,
  bordered,
}: {
  label: string;
  icon: ReactNode;
  items: MenuItem[];
  bordered?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <Button
        type="button"
        variant={bordered ? "outline" : "ghost"}
        size="icon"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        {icon}
      </Button>
      {open ? (
        <div
          role="menu"
          aria-label={label}
          className="absolute right-0 z-30 mt-1 w-52 overflow-hidden rounded-lg border border-zinc-200 bg-white py-1 shadow-lg"
        >
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              disabled={item.disabled}
              className={cn(
                "block w-full px-3 py-2 text-left text-sm disabled:opacity-40",
                item.destructive
                  ? "text-red-600 enabled:hover:bg-red-50"
                  : "text-zinc-700 enabled:hover:bg-zinc-50",
              )}
              onClick={() => {
                setOpen(false);
                item.onSelect();
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function Modal({
  title,
  onClose,
  wide,
  children,
}: {
  title: string;
  onClose: () => void;
  wide?: boolean;
  children: ReactNode;
}) {
  const titleId = useId();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const target = ref.current?.querySelector<HTMLElement>("input, textarea, select");
    (target ?? ref.current)?.focus();
    return () => previous?.focus();
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-zinc-900/40" onClick={onClose} aria-hidden />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cn(
          "relative flex max-h-[90vh] w-full flex-col rounded-2xl bg-white text-zinc-900 shadow-xl outline-none",
          wide ? "max-w-2xl" : "max-w-md",
        )}
      >
        <header className="flex items-center justify-between gap-3 border-b border-zinc-100 px-5 py-4">
          <h2 id={titleId} className="text-lg font-semibold">
            {title}
          </h2>
          <Button type="button" variant="ghost" size="icon-sm" aria-label="Close" onClick={onClose}>
            <X />
          </Button>
        </header>
        <div className="space-y-4 overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDeleteModal({
  title,
  children,
  pending,
  error,
  onConfirm,
  onClose,
}: {
  title: string;
  children: ReactNode;
  pending: boolean;
  error: unknown;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal title={title} onClose={onClose}>
      <p className="text-sm text-zinc-600">{children}</p>
      <ErrorAlert error={error} />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" disabled={pending} onClick={onClose}>
          Cancel
        </Button>
        <Button
          type="button"
          className="bg-red-600 text-white hover:bg-red-700"
          disabled={pending}
          onClick={onConfirm}
        >
          {pending ? "Deleting…" : "Delete"}
        </Button>
      </div>
    </Modal>
  );
}

export function PageSkeleton() {
  return (
    <div className="w-full space-y-4">
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-64 w-full rounded-xl" />
    </div>
  );
}

/** Loads the workspace and project shared by the project and user story pages. */
export function ProjectGate({
  projectId,
  children,
}: {
  projectId: string;
  children: (scope: ProjectScope, project: PublicProject) => ReactNode;
}) {
  const { authLoading, profile, workspaceId } = useWorkspaceContext();
  const projectQuery = useProject(workspaceId, projectId);

  if (authLoading || projectQuery.isLoading) return <PageSkeleton />;

  if (!workspaceId || (profile?.workspaces.length ?? 0) === 0) {
    return (
      <div className="mx-auto w-full max-w-lg">
        <WorkspaceOnboardingGate />
      </div>
    );
  }

  const project = projectQuery.data?.project;
  if (!project) {
    return (
      <div className="w-full space-y-4">
        <Link href="/projects" className="inline-flex items-center gap-2 text-sm text-zinc-600">
          <ArrowLeft className="size-4" />
          Back to projects
        </Link>
        <ErrorAlert error={errorMessage(projectQuery.error, "Unable to load this project")} />
      </div>
    );
  }

  return <>{children({ workspaceId, projectId }, project)}</>;
}
