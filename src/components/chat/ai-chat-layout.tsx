"use client";

import { useState } from "react";
import { PanelLeftOpen } from "lucide-react";
import { AiChatRecentsPanel } from "@/components/chat/ai-chat-recents-panel";
import { AiChatOverview } from "@/components/overview/ai-chat-overview";
import { useWorkspaceContext } from "@/hooks/use-workspace-context";
import { WorkspaceOnboardingGate } from "@/components/workspace/workspace-onboarding-gate";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { useAppContextStore } from "@/stores/app-context-store";

export function AiChatLayout() {
  const { authLoading, workspaceId, profile } = useWorkspaceContext();
  const [activeRecent, setActiveRecent] = useState<string | null>(null);
  const chatRecentsOpen = useAppContextStore((state) => state.chatRecentsOpen);
  const toggleChatRecents = useAppContextStore((state) => state.toggleChatRecents);

  if (authLoading) {
    return (
      <div className="flex h-full w-full overflow-hidden">
        <Skeleton className="hidden h-full w-[15.5rem] shrink-0 rounded-none lg:block" />
        <Skeleton className="m-6 h-64 flex-1 rounded-2xl" />
      </div>
    );
  }

  if (!workspaceId || (profile?.workspaces.length ?? 0) === 0) {
    return (
      <div className="mx-auto w-full max-w-lg overflow-y-auto px-4 py-12">
        <WorkspaceOnboardingGate />
      </div>
    );
  }

  return (
    <div className="relative flex h-full min-h-0 w-full min-w-0 overflow-hidden">
      {chatRecentsOpen ? (
        <AiChatRecentsPanel
          className="hidden lg:flex"
          activeTitle={activeRecent}
          onSelect={setActiveRecent}
          onNewChat={() => setActiveRecent(null)}
          onCollapse={toggleChatRecents}
        />
      ) : (
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          className="absolute bottom-4 left-3 z-10 hidden border-zinc-200 bg-white shadow-sm lg:inline-flex"
          onClick={toggleChatRecents}
          aria-label="Show chat sidebar"
          title="Show chat sidebar"
        >
          <PanelLeftOpen className="size-4" />
        </Button>
      )}

      <AiChatOverview key={activeRecent ?? "new"} activeRecentTitle={activeRecent} />
    </div>
  );
}
