"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Link2, Settings2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { useWorkspaceContext } from "@/hooks/use-workspace-context";
import { connectionStatusLabel } from "@/lib/format";
import { cn } from "cn";

type SettingsTab = "general" | "connections" | "users";

const TAB_ITEMS: Array<{
  id: SettingsTab;
  label: string;
  icon: typeof Settings2;
}> = [
  { id: "general", label: "General", icon: Settings2 },
  { id: "connections", label: "Connections", icon: Link2 },
  { id: "users", label: "Users", icon: Users },
];

export function WorkspaceSettingsClient() {
  const [tab, setTab] = useState<SettingsTab>("general");
  const {
    activeWorkspace,
    workspaceId,
    connections,
    connectionsLoading,
    profile,
  } = useWorkspaceContext();
  const [workspaceName, setWorkspaceName] = useState("");
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  useEffect(() => {
    setWorkspaceName(activeWorkspace?.workspaceName ?? "");
  }, [activeWorkspace?.workspaceName]);

  return (
    <div className="mx-auto w-full max-w">
      <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
        Workspace settings
      </h1>

      <SettingsTabBar tab={tab} onTabChange={setTab} className="mt-6" />

      {tab === "general" ? (
        <section className="mt-6 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
          <div className="border-b border-zinc-100 pb-4">
            <h2 className="text-base font-semibold text-zinc-900">General</h2>
            <p className="mt-1 text-sm text-zinc-500">
              Update your workspace information
            </p>
          </div>

          <div className="mt-6 space-y-2">
            <Label htmlFor="workspace-name">Name</Label>
            <Input
              id="workspace-name"
              value={workspaceName}
              onChange={(e) => setWorkspaceName(e.target.value)}
              disabled={!activeWorkspace}
              className="h-11 max-w-md border-zinc-200 bg-white"
            />
          </div>

          {saveNotice ? (
            <Alert className="mt-4 max-w-md">{saveNotice}</Alert>
          ) : null}

          <div className="mt-8 flex justify-end">
            <Button
              type="button"
              className="bg-teal-200/80 text-teal-950 hover:bg-teal-300/90"
              disabled={!activeWorkspace}
              onClick={() => {
                setSaveNotice(
                  "Workspace rename is not available in the API yet. Your display name is unchanged.",
                );
              }}
            >
              Save Changes
            </Button>
          </div>
        </section>
      ) : null}

      {tab === "connections" ? (
        <section className="mt-6 space-y-4">
          <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-100 pb-4">
              <div>
                <h2 className="text-base font-semibold text-zinc-900">
                  Salesforce organizations
                </h2>
                <p className="mt-1 text-sm text-zinc-500">
                  Connect and manage Salesforce orgs for this workspace.
                </p>
              </div>
              <Link
                href="/integrations/salesforce"
                className="inline-flex h-8 items-center rounded-lg border border-zinc-200 bg-white px-3 text-sm font-medium hover:bg-zinc-50"
              >
                Manage connections
              </Link>
            </div>

            {!workspaceId ? (
              <p className="mt-4 text-sm text-zinc-500">
                Select or create a workspace first.
              </p>
            ) : connectionsLoading ? (
              <p className="mt-4 text-sm text-zinc-500">Loading connections…</p>
            ) : connections.length === 0 ? (
              <p className="mt-4 text-sm text-zinc-500">
                No Salesforce orgs connected yet.{" "}
                <Link
                  href="/integrations/salesforce"
                  className="font-medium text-teal-700 underline"
                >
                  Connect an org
                </Link>
                .
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-zinc-100">
                {connections.map((connection) => (
                  <li
                    key={connection.id}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-zinc-900">
                        {connection.organizationName}
                      </p>
                      <p className="truncate text-xs text-zinc-500">
                        {connection.instanceUrl}
                      </p>
                    </div>
                    <Badge
                      variant={
                        connection.connectionStatus === "active"
                          ? "success"
                          : connection.connectionStatus === "error"
                            ? "destructive"
                            : "warning"
                      }
                    >
                      {connectionStatusLabel(connection.connectionStatus)}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      ) : null}

      {tab === "users" ? (
        <section className="mt-6 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
          <div className="border-b border-zinc-100 pb-4">
            <h2 className="text-base font-semibold text-zinc-900">Users</h2>
            <p className="mt-1 text-sm text-zinc-500">
              People with access to this workspace
            </p>
          </div>

          {profile?.user ? (
            <ul className="mt-4 space-y-3">
              <li className="flex items-center gap-3 rounded-xl border border-zinc-100 bg-zinc-50/50 px-4 py-3">
                <UserAvatar name={profile.user.fullName} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-zinc-900">
                    {profile.user.fullName}
                  </p>
                  <p className="truncate text-xs text-zinc-500">
                    {profile.user.email}
                  </p>
                </div>
                <Badge variant="muted">
                  {activeWorkspace?.role ?? "member"}
                </Badge>
              </li>
            </ul>
          ) : (
            <p className="mt-4 text-sm text-zinc-500">
              Unable to load workspace members.
            </p>
          )}

          <p className="mt-6 text-xs text-zinc-400">
            Inviting teammates and role management will be added in a future
            release.
          </p>
        </section>
      ) : null}
    </div>
  );
}

function SettingsTabBar({
  tab,
  onTabChange,
  className,
}: {
  tab: SettingsTab;
  onTabChange: (tab: SettingsTab) => void;
  className?: string;
}) {
  return (
    <div className={cn("inline-flex rounded-xl bg-zinc-100/90 p-1", className)}>
      {TAB_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = tab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onTabChange(item.id)}
            className={cn(
              "inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors",
              active
                ? "bg-white text-zinc-900 shadow-sm"
                : "text-zinc-500 hover:text-zinc-800",
            )}
          >
            <Icon className="size-4" aria-hidden />
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

function UserAvatar({ name }: { name: string }) {
  const initial = name.trim().charAt(0).toUpperCase() || "?";
  return (
    <div
      className="flex size-10 shrink-0 items-center justify-center rounded-full bg-teal-100 text-sm font-semibold text-teal-800"
      aria-hidden
    >
      {initial}
    </div>
  );
}
