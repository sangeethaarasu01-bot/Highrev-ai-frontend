"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { MoreHorizontal, Plus } from "lucide-react";
import { ApiClientError } from "@/lib/api-client";
import {
  disconnectSalesforceConnection,
  refreshSalesforceConnection,
  validateSalesforceConnection,
} from "@/lib/api/salesforce";
import type {
  PublicSalesforceConnection,
  PublicWorkspaceMember,
} from "@/lib/api/types";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/format";
import { SalesforceLogoTile } from "@/components/settings/salesforce-cloud-icon";
import { cn } from "cn";

const addConnectionButtonClass =
  "h-10 shrink-0 rounded-lg bg-teal-200/90 px-4 text-sm font-medium text-teal-950 hover:bg-teal-300/90";

function readConnectionLimit(): number {
  const raw = process.env.NEXT_PUBLIC_SALESFORCE_CONNECTION_LIMIT;
  const parsed = raw ? Number.parseInt(raw, 10) : 2;
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 2;
}

export type WorkspaceConnectionsSettingsProps = {
  workspaceId: string | null;
  hasWorkspace: boolean;
  connections: PublicSalesforceConnection[];
  connectionsLoading: boolean;
  members: PublicWorkspaceMember[];
  membersLoading: boolean;
  refetchConnections: () => Promise<unknown>;
  onNeedWorkspace: () => void;
};

export function WorkspaceConnectionsSettings(
  props: WorkspaceConnectionsSettingsProps,
) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const noticeParam = searchParams.get("notice");
  const [listNotice, setListNotice] = useState<string | null>(null);
  const noticeCleaned = useRef(false);

  useEffect(() => {
    if (!noticeParam || noticeCleaned.current) {
      return;
    }
    noticeCleaned.current = true;
    setListNotice(noticeParam);
    void props.refetchConnections();
    const next = new URLSearchParams(searchParams.toString());
    next.delete("notice");
    const query = next.toString();
    router.replace(query ? `/settings?${query}` : "/settings?tab=connections", {
      scroll: false,
    });
  }, [noticeParam, props, router, searchParams]);

  return (
    <ConnectionsListPanel
      {...props}
      connectionLimit={readConnectionLimit()}
      listNotice={listNotice}
      onAddConnection={() => router.push("/settings/connect")}
    />
  );
}

function ConnectionsListPanel({
  workspaceId,
  hasWorkspace,
  connections,
  connectionsLoading,
  members,
  membersLoading,
  connectionLimit,
  listNotice,
  onAddConnection,
  onNeedWorkspace,
  refetchConnections,
}: WorkspaceConnectionsSettingsProps & {
  connectionLimit: number;
  listNotice: string | null;
  onAddConnection: () => void;
}) {
  const queryClient = useQueryClient();
  const [actionError, setActionError] = useState<string | null>(null);

  const memberNameByUserId = useMemo(() => {
    const map = new Map<string, string>();
    for (const member of members) {
      if (member.userId) {
        map.set(member.userId, member.fullName);
      }
    }
    return map;
  }, [members]);

  const sortedConnections = useMemo(
    () =>
      [...connections].sort(
        (a, b) =>
          new Date(b.lastConnectedAt).getTime() -
          new Date(a.lastConnectedAt).getTime(),
      ),
    [connections],
  );

  const activeConnectionCount = connections.filter(
    (c) => c.connectionStatus === "active",
  ).length;
  const atConnectionLimit = activeConnectionCount >= connectionLimit;

  const runConnectionAction = async (
    label: string,
    fn: () => Promise<unknown>,
  ) => {
    setActionError(null);
    try {
      await fn();
      if (workspaceId) {
        await queryClient.invalidateQueries({
          queryKey: ["salesforce", "connections", workspaceId],
        });
        await refetchConnections();
      }
    } catch (error) {
      setActionError(
        error instanceof ApiClientError
          ? error.message
          : `Unable to ${label}`,
      );
    }
  };

  return (
    <div className="mt-2">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-zinc-900">
            Salesforce connections in this Workspace
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-zinc-500">
            Manage your connected Salesforce org and add the Sub orgs under each
            connection.
          </p>
        </div>
        <Button
          type="button"
          className={addConnectionButtonClass}
          disabled={!hasWorkspace || !workspaceId}
          onClick={() => {
            if (!hasWorkspace || !workspaceId) {
              onNeedWorkspace();
              return;
            }
            onAddConnection();
          }}
        >
          <Plus className="size-4" aria-hidden />
          Add New Connection
        </Button>
      </div>

      {listNotice ? <Alert className="mt-4">{listNotice}</Alert> : null}
      {actionError ? (
        <Alert variant="destructive" className="mt-4">
          {actionError}
        </Alert>
      ) : null}

      {!hasWorkspace ? (
        <p className="mt-6 text-sm text-zinc-500">
          Create a workspace on the General tab first.
        </p>
      ) : !workspaceId ? (
        <p className="mt-6 text-sm text-zinc-500">
          Select or create a workspace first.
        </p>
      ) : connectionsLoading || membersLoading ? (
        <p className="mt-6 text-sm text-zinc-500">Loading connections…</p>
      ) : sortedConnections.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-zinc-200 bg-zinc-50/80 px-6 py-10 text-center">
          <SalesforceLogoTile size="md" className="mx-auto" />
          <p className="mt-4 text-sm text-zinc-600">
            No Salesforce orgs connected yet.
          </p>
          <Button
            type="button"
            className={cn(addConnectionButtonClass, "mt-4")}
            onClick={onAddConnection}
          >
            Connect Salesforce
          </Button>
        </div>
      ) : (
        <ul className="mt-6 space-y-4">
          {sortedConnections.map((connection) => (
            <ConnectionCard
              key={connection.id}
              connection={connection}
              createdByName={
                connection.connectedByName ??
                memberNameByUserId.get(connection.connectedBy) ??
                "Workspace member"
              }
              atConnectionLimit={atConnectionLimit}
              onValidate={() =>
                runConnectionAction("validate connection", () =>
                  validateSalesforceConnection(workspaceId, connection.id),
                )
              }
              onRefresh={() =>
                runConnectionAction("refresh connection", () =>
                  refreshSalesforceConnection(workspaceId, connection.id),
                )
              }
              onDisconnect={() =>
                runConnectionAction("disconnect", () =>
                  disconnectSalesforceConnection(workspaceId, connection.id),
                )
              }
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function ConnectionCard({
  connection,
  createdByName,
  atConnectionLimit,
  onValidate,
  onRefresh,
  onDisconnect,
}: {
  connection: PublicSalesforceConnection;
  createdByName: string;
  atConnectionLimit: boolean;
  onValidate: () => void;
  onRefresh: () => void;
  onDisconnect: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) {
      return;
    }
    const onDocClick = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [menuOpen]);

  return (
    <li className="list-none rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
      <div className="flex items-start gap-4">
        <SalesforceLogoTile size="sm" />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 pt-0.5">
              <p className="truncate text-base font-semibold text-zinc-900">
                {connection.organizationName}
              </p>
              <p className="mt-1 truncate text-sm text-zinc-500">
                {connection.instanceUrl}
              </p>
            </div>
            <div className="relative -mr-1 shrink-0" ref={menuRef}>
              <button
                type="button"
                aria-label="Connection actions"
                className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100"
                onClick={() => setMenuOpen((open) => !open)}
              >
                <MoreHorizontal className="size-5" />
              </button>
              {menuOpen ? (
                <div className="absolute right-0 z-10 mt-1 w-44 rounded-lg border border-zinc-200 bg-white py-1 shadow-lg">
                  <MenuItem
                    onClick={() => {
                      setMenuOpen(false);
                      onValidate();
                    }}
                  >
                    Validate
                  </MenuItem>
                  <MenuItem
                    onClick={() => {
                      setMenuOpen(false);
                      onRefresh();
                    }}
                  >
                    Refresh token
                  </MenuItem>
                  <MenuItem
                    destructive
                    onClick={() => {
                      setMenuOpen(false);
                      if (
                        window.confirm(
                          `Disconnect ${connection.organizationName}?`,
                        )
                      ) {
                        onDisconnect();
                      }
                    }}
                  >
                    Disconnect
                  </MenuItem>
                </div>
              ) : null}
            </div>
          </div>

          <dl className="mt-4 grid gap-1 text-sm text-zinc-600 sm:grid-cols-3">
            <div>
              <dt className="text-zinc-400">Created by</dt>
              <dd className="font-medium text-zinc-800">{createdByName}</dd>
            </div>
            <div>
              <dt className="text-zinc-400">Connected on</dt>
              <dd className="font-medium text-zinc-800">
                {formatDateTime(connection.lastConnectedAt)}
              </dd>
            </div>
            <div>
              <dt className="text-zinc-400">Updated on</dt>
              <dd className="font-medium text-zinc-800">
                {formatDateTime(connection.updatedAt)}
              </dd>
            </div>
          </dl>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-4">
            <div className="max-w-xl">
              <p className="text-sm font-medium text-zinc-800">
                Allow changes only through sub-orgs
              </p>
              <p className="mt-0.5 text-xs text-zinc-500">
                Limit metadata changes to linked sub-orgs (coming soon).
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={false}
              disabled
              className="relative h-6 w-11 shrink-0 cursor-not-allowed rounded-full bg-zinc-200 opacity-60"
            >
              <span className="absolute left-0.5 top-0.5 size-5 rounded-full bg-white shadow" />
            </button>
          </div>

          <div className="mt-4 rounded-xl border border-dashed border-zinc-200 bg-zinc-50/60 px-4 py-5 text-center">
            <p className="text-sm text-zinc-600">
              Connect a scratch, developer, or sandbox org you already created to
              use it as a sub org
            </p>
            <button
              type="button"
              disabled={atConnectionLimit}
              className={cn(
                "mt-3 text-sm font-semibold",
                atConnectionLimit
                  ? "cursor-not-allowed text-zinc-400"
                  : "text-teal-700 hover:text-teal-800",
              )}
              title={
                atConnectionLimit
                  ? "Connection limit reached — upgrade or disconnect an org first"
                  : "Sub-org linking is not available yet"
              }
            >
              Connect Sub Org
            </button>
          </div>
        </div>
      </div>
    </li>
  );
}

function MenuItem({
  children,
  onClick,
  destructive,
}: {
  children: React.ReactNode;
  onClick: () => void;
  destructive?: boolean;
}) {
  return (
    <button
      type="button"
      className={cn(
        "block w-full px-3 py-2 text-left text-sm",
        destructive
          ? "text-red-700 hover:bg-red-50"
          : "text-zinc-800 hover:bg-zinc-50",
      )}
      onClick={onClick}
    >
      {children}
    </button>
  );
}