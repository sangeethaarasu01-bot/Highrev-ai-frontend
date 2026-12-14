"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Code2,
  FileText,
  GitBranch,
  Mic,
  Paperclip,
  Search,
  Send,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useWorkspaceContext } from "@/hooks/use-workspace-context";
import { cn } from "cn";

const QUICK_TEMPLATES = [
  {
    title: "Org Analysis & Intelligence",
    description:
      "Get a complete breakdown of your Salesforce org's metadata, automation, code, and integrations in one unified view.",
    href: "/organization-explorer/objects",
    icon: Search,
    iconClass: "text-violet-600 bg-violet-50",
  },
  {
    title: "Business Process generator",
    description:
      "Map and visualize end-to-end business flows across objects, automation, and user actions to identify bottlenecks and gaps.",
    icon: GitBranch,
    iconClass: "text-emerald-600 bg-emerald-50",
    disabled: true,
  },
  {
    title: "Build on Salesforce",
    description:
      "Start with pre-built templates and push implementations directly to Salesforce, from idea to deployed in minutes.",
    icon: Code2,
    iconClass: "text-amber-600 bg-amber-50",
    disabled: true,
  },
  {
    title: "Documentation",
    description:
      "Generate admin guides, technical docs, and debug log reports straight from your org's live metadata.",
    href: "/extraction-history",
    icon: FileText,
    iconClass: "text-sky-600 bg-sky-50",
  },
] as const;

type AiChatOverviewProps = {
  activeRecentTitle?: string | null;
};

export function AiChatOverview({ activeRecentTitle = null }: AiChatOverviewProps) {
  const { activeConnection } = useWorkspaceContext();
  const [prompt, setPrompt] = useState("");

  const orgName = activeConnection?.organizationName ?? "your org";

  const headline = activeRecentTitle ? (
    <span className="block max-w-3xl truncate px-4">{activeRecentTitle}</span>
  ) : (
    <>
      How can I help with{" "}
      <span className="font-semibold text-zinc-900">{orgName}</span>?
    </>
  );

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center overflow-hidden px-4 pb-4 pt-6 sm:px-8">
        <h1 className="text-center text-2xl font-normal tracking-tight text-zinc-800 sm:text-[1.65rem]">
          {headline}
        </h1>

        {!activeRecentTitle ? (
          <div className="mt-6 w-full max-w-6xl shrink-0">
            <div className="mb-3 flex items-center gap-2">
              <span className="text-sm text-zinc-500">Quick templates</span>
              <Badge className="border-0 bg-sky-100 px-1.5 text-[10px] font-semibold uppercase tracking-wide text-sky-700">
                New
              </Badge>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {QUICK_TEMPLATES.map((template) => {
                const Icon = template.icon;
                const card = (
                  <article
                    className={cn(
                      "h-full rounded-xl border border-zinc-200 bg-white p-4 text-left shadow-sm transition-shadow hover:shadow-md",
                      "disabled" in template && template.disabled && "cursor-default",
                    )}
                  >
                    <div className="flex flex-col gap-3">
                      <div
                        className={cn(
                          "flex size-10 shrink-0 items-center justify-center rounded-lg",
                          template.iconClass,
                        )}
                      >
                        <Icon className="size-5" aria-hidden />
                      </div>
                      <div className="min-w-0 space-y-1.5">
                        <p className="text-sm font-semibold leading-snug text-zinc-900">
                          {template.title}
                        </p>
                        <p className="text-xs leading-relaxed text-zinc-500">
                          {template.description}
                        </p>
                      </div>
                    </div>
                  </article>
                );

                if ("href" in template && template.href) {
                  return (
                    <Link key={template.title} href={template.href} className="block h-full">
                      {card}
                    </Link>
                  );
                }

                return <div key={template.title}>{card}</div>;
              })}
            </div>
          </div>
        ) : (
          <p className="mt-6 max-w-lg text-center text-sm text-zinc-500">
            Conversation history will appear here when chat is connected to the
            backend.
          </p>
        )}
      </div>

      <form
        className="shrink-0 border-t border-zinc-100 bg-white px-4 py-3 sm:px-8"
        onSubmit={(e) => {
          e.preventDefault();
        }}
      >
        <div className="mx-auto flex w-full max-w-3xl items-center gap-2 rounded-full border border-zinc-200 bg-white px-3 py-2 shadow-sm">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="shrink-0 text-zinc-500"
            disabled
            aria-label="Attach file"
          >
            <Paperclip className="size-4" />
          </Button>
          <Input
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ask anything about the connected Salesforce org"
            className="h-10 flex-1 border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
            aria-label="Ask about your Salesforce org"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="shrink-0 text-zinc-500"
            disabled
            aria-label="Voice input"
          >
            <Mic className="size-4" />
          </Button>
          <Button
            type="submit"
            size="icon-sm"
            className="shrink-0 rounded-full bg-teal-600 text-white hover:bg-teal-700"
            disabled
            title="AI chat responses are coming soon"
            aria-label="Send message"
          >
            <Send className="size-4" />
          </Button>
        </div>
      </form>
    </div>
  );
}