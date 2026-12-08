"use client";

import { useEffect, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, Loader2, PlugZap, RefreshCw, ShieldCheck, Unplug } from "lucide-react";
import { ApiClientError } from "@/lib/api-client";
import {
  beginSalesforceConnect,
  disconnectSalesforceConnection,
  refreshSalesforceConnection,
  validateSalesforceConnection,
} from "@/lib/api/salesforce";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { connectionStatusLabel, formatDateTime } from "@/lib/format";
import type { SalesforceEnvironment, PublicSalesforceConnection } from "@/lib/api/types";
import { useWorkspaceContext } from "@/hooks/use-workspace-context";

export function SalesforceOrganizationsClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const {
    workspaceId,
    connections,
    connectionsLoading,
    refetchConnections,
  } = useWorkspaceContext();

  const oauthStatus = searchParams.get("status");
  const oauthMessage = searchParams.get("message");

  useEffect(() => {
    if (oauthStatus === "success" || oauthStatus === "error") {
      void refetchConnections();
    }
  }, [oauthStatus, refetchConnections]);

  const connectMutation = useMutation({
    mutationFn: async (environment: SalesforceEnvironment) => {
      if (!workspaceId) {
        throw new Error("Workspace is required");
      }
      return beginSalesforceConnect({ workspaceId, environment });
    },
    onSuccess: (data) => {
      window.location.assign(data.authorizationUrl);
    },
  });

  const validateMutation = useMutation({
    mutationFn: (connectionId: string) =>
      validateSalesforceConnection(workspaceId!, connectionId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["salesforce", "connections", workspaceId] });
    },
  });

  const refreshMutation = useMutation({
    mutationFn: (connectionId: string) =>
      refreshSalesforceConnection(workspaceId!, connectionId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["salesforce", "connections", workspaceId] });
    },
  });

  const disconnectMutation = useMutation({
    mutationFn: (connectionId: string) =>
      disconnectSalesforceConnection(workspaceId!, connectionId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["salesforce", "connections", workspaceId] });
    },
  });

  const sortedConnections = useMemo(
    () =>
      [...connections].sort(
        (a, b) =>
          new Date(b.lastConnectedAt).getTime() - new Date(a.lastConnectedAt).getTime(),
      ),
    [connections],
  );

  useEffect(() => {
    if (!workspaceId || connectionsLoading) {
      return;
    }
    if (sortedConnections.length > 0) {
      return;
    }
    if (oauthStatus === "success" || oauthStatus === "error") {
      return;
    }
    router.replace("/settings/connect");
  }, [
    connectionsLoading,
    oauthStatus,
    router,
    sortedConnections.length,
    workspaceId,
  ]);

  const actionError =
    connectMutation.error instanceof ApiClientError
      ? connectMutation.error.message
      : validateMutation.error instanceof ApiClientError
        ? validateMutation.error.message
        : disconnectMutation.error instanceof ApiClientError
          ? disconnectMutation.error.message
          : refreshMutation.error instanceof ApiClientError
            ? refreshMutation.error.message
            : null;

  if (!workspaceId) {
    return <Alert>No workspace available.</Alert>;
  }

  if (sortedConnections.length === 0 && !connectionsLoading) {
    return (
      <div className="mx-auto w-full max-w-xl py-8 text-center text-sm text-zinc-500">
        Opening Salesforce connect…
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <PageHeader />
      {oauthStatus === "success" ? (
        <Alert variant="default">Salesforce connection completed successfully.</Alert>
      ) : null}
      {oauthStatus === "error" && oauthMessage ? (
        <Alert variant="destructive">{oauthMessage}</Alert>
      ) : null}
      {actionError ? <Alert variant="destructive">{actionError}</Alert> : null}

      <Card>
        <CardHeader>
          <CardTitle>Connect Salesforce Organization</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button
            onClick={() => {
              window.location.assign("/settings/connect");
            }}
            disabled={connectMutation.isPending}
          >
            <PlugZap />
            Connect Salesforce
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Connected Organizations</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {connectionsLoading ? (
            <p className="text-sm text-muted-foreground">Loading connections…</p>
          ) : sortedConnections.length === 0 ? (
            <p className="text-sm text-muted-foreground">No Salesforce organizations connected.</p>
          ) : (
            sortedConnections.map((connection) => (
              <ConnectionRow
                key={connection.id}
                connection={connection}
                onValidate={() => validateMutation.mutate(connection.id)}
                onRefresh={() => refreshMutation.mutate(connection.id)}
                onDisconnect={() => disconnectMutation.mutate(connection.id)}
                validating={
                  validateMutation.isPending &&
                  validateMutation.variables === connection.id
                }
                refreshing={
                  refreshMutation.isPending &&
                  refreshMutation.variables === connection.id
                }
                disconnecting={
                  disconnectMutation.isPending &&
                  disconnectMutation.variables === connection.id
                }
              />
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function PageHeader() {
  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">Salesforce Organizations</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Manage Salesforce OAuth connections for the active workspace.
      </p>
    </div>
  );
}

function ConnectionRow({
  connection,
  onValidate,
  onRefresh,
  onDisconnect,
  validating,
  refreshing,
  disconnecting,
}: {
  connection: PublicSalesforceConnection;
  onValidate: () => void;
  onRefresh: () => void;
  onDisconnect: () => void;
  validating: boolean;
  refreshing: boolean;
  disconnecting: boolean;
}) {
  return (
    <div className="rounded-lg border border-border p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-medium">{connection.organizationName}</p>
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
            <Badge variant="outline">{connection.environment}</Badge>
          </div>
          <p className="mt-1 break-all font-mono text-xs text-muted-foreground">
            {connection.instanceUrl}
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            Org ID {connection.salesforceOrgId} · Connected{" "}
            {formatDateTime(connection.lastConnectedAt)} · Last validated{" "}
            {formatDateTime(connection.lastValidatedAt)}
          </p>
          {connection.statusMessage ? (
            <p className="mt-1 text-xs text-muted-foreground">{connection.statusMessage}</p>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href={connection.instanceUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-7 items-center gap-1 rounded-lg border border-border px-2.5 text-xs font-medium hover:bg-muted"
          >
            <ExternalLink className="size-3.5" />
            Open instance
          </a>
          <Button variant="outline" size="sm" onClick={onValidate} disabled={validating}>
            {validating ? <Loader2 className="animate-spin" /> : <ShieldCheck />}
            Validate
          </Button>
          <Button variant="outline" size="sm" onClick={onRefresh} disabled={refreshing}>
            {refreshing ? <Loader2 className="animate-spin" /> : <RefreshCw />}
            Refresh
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={onDisconnect}
            disabled={disconnecting}
          >
            {disconnecting ? <Loader2 className="animate-spin" /> : <Unplug />}
            Disconnect
          </Button>
        </div>
      </div>
    </div>
  );
}