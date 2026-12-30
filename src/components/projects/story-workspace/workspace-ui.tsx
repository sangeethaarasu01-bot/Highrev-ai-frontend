"use client";

import type { ReactNode } from "react";
import { cn } from "cn";
import { Loader2, MessageSquare } from "lucide-react";
import { ErrorAlert } from "@/components/projects/project-ui";
import { Button } from "@/components/ui/button";
import type { StoryRef, StoryWorkspace } from "@/lib/api/story-workspace";
import type { PublicGeneratedArtifact, PublicTechnicalDesign, PublicUserStory } from "@/lib/api/types";

export type TabProps = {
  storyRef: StoryRef;
  story: PublicUserStory;
  design: PublicTechnicalDesign | undefined;
  artifacts: PublicGeneratedArtifact[];
  workspace: StoryWorkspace;
  chatOpen: boolean;
  onToggleChat: () => void;
  onGoTo: (tab: "design" | "code") => void;
};

export function ChatToggle({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  return (
    <Button
      type="button"
      variant="outline"
      size="icon-sm"
      aria-label={open ? "Hide assistant" : "Show assistant"}
      title={open ? "Hide assistant" : "Show assistant"}
      aria-pressed={open}
      onClick={onToggle}
    >
      <MessageSquare />
    </Button>
  );
}

export function Toolbar({ children, actions }: { children: ReactNode; actions: ReactNode }) {
  return (
    <div className="flex min-h-11 shrink-0 flex-wrap items-center justify-between gap-2 border-b border-zinc-200 px-4 py-2 lg:px-6">
      <div className="flex min-w-0 flex-wrap items-center gap-3 text-sm text-zinc-700">{children}</div>
      <div className="flex flex-wrap items-center gap-2">{actions}</div>
    </div>
  );
}

/** Two-pane layout: a list on the left and the selected item on the right. */
export function SplitPane({ list, children }: { list: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col md:flex-row">
      <div className="max-h-72 shrink-0 overflow-y-auto border-b border-zinc-200 bg-zinc-50/60 md:max-h-none md:w-64 md:border-r md:border-b-0 2xl:w-80">
        {list}
      </div>
      <div className="min-w-0 flex-1 p-4 md:overflow-y-auto lg:p-6">{children}</div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  busy,
  error,
  children,
  action,
}: {
  icon?: ReactNode;
  title: string;
  busy?: boolean;
  error?: unknown;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-1 items-center justify-center overflow-y-auto px-6 py-14">
      <div className="flex w-full max-w-md flex-col items-center gap-3 text-center">
        <span className="text-zinc-400 [&_svg]:size-9">
          {busy ? <Loader2 className="animate-spin text-teal-600" aria-hidden /> : icon}
        </span>
        <h2 role={busy ? "status" : undefined} className="text-base font-semibold text-zinc-900">
          {title}
        </h2>
        {children ? <p className="text-sm leading-6 text-zinc-500">{children}</p> : null}
        {error ? (
          <div className="w-full text-left">
            <ErrorAlert error={error} />
          </div>
        ) : null}
        {action ? <div className="mt-2 flex flex-wrap justify-center gap-2">{action}</div> : null}
      </div>
    </div>
  );
}

export function Notice({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("shrink-0 space-y-2 px-4 pt-3 empty:hidden lg:px-6", className)}>{children}</div>;
}
