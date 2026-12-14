"use client";

import { PanelLeftClose, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "cn";

const MOCK_RECENTS = [
  "Omnichannel Lead Management Summary",
  "Einstein and Agentforce Integration",
  "Email-to-Lead Flow Architecture",
  "Escalated Case Milestone Rule Setup",
  "Support Escalation Policy Requirements",
  "Case Auto-Response Rules Overview",
  "Customer Account Ownership Flow",
  "Lead Assignment Rules and Queues",
];

type AiChatRecentsPanelProps = {
  activeTitle: string | null;
  onSelect: (title: string) => void;
  onNewChat: () => void;
  onCollapse: () => void;
  className?: string;
};

export function AiChatRecentsPanel({
  activeTitle,
  onSelect,
  onNewChat,
  onCollapse,
  className,
}: AiChatRecentsPanelProps) {
  return (
    <aside
      className={cn(
        "flex h-full w-[15.5rem] shrink-0 flex-col border-r border-zinc-200 bg-white",
        className,
      )}
    >
      <div className="p-3">
        <Button
          type="button"
          variant="outline"
          className="h-10 w-full justify-center gap-2 border-teal-200 bg-teal-50/50 text-sm font-medium text-teal-900 hover:bg-teal-50"
          onClick={onNewChat}
        >
          <Plus className="size-4" />
          New Chat
        </Button>
      </div>

      <div className="flex items-center justify-between px-4 pb-2">
        <span className="text-xs font-medium text-zinc-500">Recents</span>
        <button
          type="button"
          className="rounded-md p-1 text-zinc-400 hover:bg-zinc-50 hover:text-zinc-600"
          aria-label="Search recent chats"
          disabled
          title="Search coming soon"
        >
          <Search className="size-3.5" />
        </button>
      </div>

      <nav
        className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-2 pb-2"
        aria-label="Recent chats"
      >
        <ul className="space-y-0.5">
          {MOCK_RECENTS.map((title) => {
            const active = activeTitle === title;
            return (
              <li key={title}>
                <button
                  type="button"
                  onClick={() => onSelect(title)}
                  className={cn(
                    "w-full truncate rounded-lg px-2 py-2 text-left text-sm text-zinc-700 transition-colors",
                    active ? "bg-zinc-100 font-medium text-zinc-900" : "hover:bg-zinc-50",
                  )}
                >
                  {title}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="flex justify-end border-t border-zinc-100 p-2">
        <button
          type="button"
          onClick={onCollapse}
          className="rounded-md p-2 text-zinc-500 hover:bg-zinc-50 hover:text-zinc-800"
          aria-label="Hide chat sidebar"
          title="Hide chat sidebar"
        >
          <PanelLeftClose className="size-4" />
        </button>
      </div>
    </aside>
  );
}