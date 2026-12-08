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
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useWorkspaceContext } from "@/hooks/use-workspace-context";
import { WorkspaceSetupClient } from "@/components/workspace/workspace-setup-client";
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
    href: "/ai-analysis",
    icon: GitBranch,
    iconClass: "text-emerald-600 bg-emerald-50",
    soon: true,
  },
  {
    title: "Build on Salesforce",
    description:
      "Start with pre-built templates and push implementations directly to Salesforce, from idea to deployed in minutes.",
    href: "/ai-analysis",
    icon: Code2,
    iconClass: "text-amber-600 bg-amber-50",
    soon: true,
  },
  {
    title: "Documentation",
    description:
      "Generate admin guides, technical docs, and debug log reports straight from your org's live metadata.",
    href: "/extraction-history",
    icon: FileText,
    iconClass: "text-sky-600 bg-sky-50",
  },
];

type QuickTemplate = (typeof QUICK_TEMPLATES)[number];

export function AiChatOverview() {
  const { authLoading, activeConnection, workspaceId, profile } =
    useWorkspaceContext();
  const [prompt, setPrompt] = useState("");

  const orgLabel = activeConnection?.organizationName ?? "your Salesforce org";
  const headline = `How can I help with ${activeConnection?.organizationName ?? "your org"}?`;

  if (authLoading) {
    return (
      <div className="mx-auto w-full max-w-4xl space-y-4 px-4 py-12">
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (!workspaceId || (profile?.workspaces.length ?? 0) === 0) {
    return (
      <div className="mx-auto w-full max-w-lg px-4 py-12">
        <WorkspaceSetupClient />
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 pb-8 pt-6 lg:px-0">
      <div className="flex flex-1 flex-col items-center justify-center">
        <h1 className="text-center text-2xl font-semibold tracking-tight text-zinc-900 sm:text-[1.65rem]">
          {headline}
        </h1>

        <div className="mt-10 w-full">
          <div className="mb-3 flex items-center gap-2">
            <span className="text-sm text-zinc-500">Quick templates</span>
            <Badge className="border-0 bg-sky-100 text-[10px] font-semibold uppercase tracking-wide text-sky-700">
              New
            </Badge>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {QUICK_TEMPLATES.map((template: QuickTemplate) => {
              const Icon = template.icon;
              const card = (
                <article
                  key={template.title}
                  className={cn(
                    "group rounded-xl border border-zinc-200 bg-white p-4 text-left shadow-sm transition-shadow hover:shadow-md",
                    "soon" in template && template.soon && "opacity-90",
                  )}
                >
                  <div className="flex gap-3">
                    <div
                      className={cn(
                        "flex size-10 shrink-0 items-center justify-center rounded-lg",
                        template.iconClass,
                      )}
                    >
                      <Icon className="size-5" aria-hidden />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <p className="text-sm font-semibold text-zinc-900">{template.title}</p>
                      <p className="text-xs leading-relaxed text-zinc-500">{template.description}</p>
                      {"soon" in template && template.soon ? (
                        <span className="text-[10px] font-medium uppercase tracking-wide text-zinc-400">
                          Coming soon
                        </span>
                      ) : null}
                    </div>
                  </div>
                </article>
              );

              if ("soon" in template && template.soon) {
                return card;
              }

              return (
                <Link key={template.title} href={template.href} className="block">
                  {card}
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      <form
        className="mt-8 w-full"
        onSubmit={(e) => {
          e.preventDefault();
        }}
      >
        <div className="flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-3 py-2 shadow-sm ring-1 ring-black/[0.02]">
          <Button type="button" variant="ghost" size="icon-sm" className="shrink-0 text-zinc-500" disabled>
            <Paperclip className="size-4" />
          </Button>
          <Input
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={`Ask anything about the connected Salesforce org`}
            className="h-10 flex-1 border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
            aria-label="Ask about your Salesforce org"
          />
          <Button type="button" variant="ghost" size="icon-sm" className="shrink-0 text-zinc-500" disabled>
            <Mic className="size-4" />
          </Button>
          <Button
            type="submit"
            size="icon-sm"
            className="shrink-0 rounded-full bg-teal-600 text-white hover:bg-teal-700"
            disabled
            title="AI chat responses are coming soon"
          >
            <Send className="size-4" />
          </Button>
        </div>
        <p className="mt-2 text-center text-xs text-zinc-400">
          Signed in as {profile?.user.fullName ?? "your account"} · Context: {orgLabel}
        </p>
      </form>
    </div>
  );
}
