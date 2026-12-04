"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Loader2, Shield } from "lucide-react";
import { ApiClientError } from "@/lib/api-client";
import {
  beginSalesforceConnect,
  fetchSalesforceConnection,
} from "@/lib/api/salesforce";
import type { SalesforceEnvironment } from "@/lib/api/types";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { SalesforceLogoTile } from "@/components/settings/salesforce-cloud-icon";
import { useWorkspaceContext } from "@/hooks/use-workspace-context";
import { useAppContextStore } from "@/stores/app-context-store";
import { cn } from "cn";

const addConnectionButtonClass =
  "h-10 shrink-0 rounded-lg bg-teal-200/90 px-4 text-sm font-medium text-teal-950 hover:bg-teal-300/90";

function readConnectionLimit(): number {
  const raw = process.env.NEXT_PUBLIC_SALESFORCE_CONNECTION_LIMIT;
  const parsed = raw ? Number.parseInt(raw, 10) : 2;
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 2;
}

export function SalesforceConnectClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const oauthHandled = useRef(false);

  const { workspaceId, connections, profile, refetchConnections, workspaces } =
    useWorkspaceContext();
  const setWorkspaceId = useAppContextStore((s) => s.setWorkspaceId);
  const setSalesforceConnectionId = useAppContextStore(
    (s) => s.setSalesforceConnectionId,
  );

  const [oauthError, setOauthError] = useState<string | null>(null);
  const [finishingOAuth, setFinishingOAuth] = useState(false);

  const oauthStatus = searchParams.get("status");
  const oauthMessage = searchParams.get("message");
  const returnedConnectionId = searchParams.get("connectionId");
  const returnedWorkspaceId = searchParams.get("workspaceId");

  const connectionLimit = readConnectionLimit();
  const activeConnectionCount = useMemo(
    () =>
      connections.filter(
        (connection) => connection.connectionStatus === "active",
      ).length,
    [connections],
  );
  const limitReached = activeConnectionCount >= connectionLimit;
  const hasWorkspace = workspaces.length > 0 && Boolean(workspaceId);
  const workspaceReady = hasWorkspace && Boolean(workspaceId);
  const firstName = profile?.user.fullName?.trim().split(/\s+/)[0] ?? "there";

  useEffect(() => {
    if (!oauthStatus || oauthHandled.current) {
      return;
    }
    oauthHandled.current = true;

    void (async () => {
      if (oauthStatus === "error") {
        setOauthError(oauthMessage ?? "Salesforce connection failed.");
        router.replace("/settings/connect", { scroll: false });
        return;
      }

      if (oauthStatus !== "success") {
        return;
      }

      setFinishingOAuth(true);
      try {
        const targetWorkspaceId = returnedWorkspaceId ?? workspaceId;
        if (!targetWorkspaceId) {
          throw new Error(
            "Workspace context is missing after Salesforce OAuth.",
          );
        }

        if (returnedWorkspaceId && returnedWorkspaceId !== workspaceId) {
          setWorkspaceId(returnedWorkspaceId);
        }

        await queryClient.invalidateQueries({
          queryKey: ["salesforce", "connections", targetWorkspaceId],
        });
        await refetchConnections();

        let successMessage = "Salesforce connection completed successfully.";
        if (returnedConnectionId) {
          const { connection } = await fetchSalesforceConnection(
            targetWorkspaceId,
            returnedConnectionId,
          );
          setSalesforceConnectionId(connection.id);
          successMessage = `${connection.organizationName} connected successfully.`;
        }

        router.replace(
          `/settings?tab=connections&notice=${encodeURIComponent(successMessage)}`,
          { scroll: false },
        );
      } catch (error) {
        setOauthError(
          error instanceof ApiClientError
            ? error.message
            : error instanceof Error
              ? error.message
              : "Unable to load the new Salesforce connection.",
        );
        router.replace("/settings/connect", { scroll: false });
      } finally {
        setFinishingOAuth(false);
      }
    })();
  }, [
    oauthMessage,
    oauthStatus,
    queryClient,
    refetchConnections,
    returnedConnectionId,
    returnedWorkspaceId,
    router,
    setSalesforceConnectionId,
    setWorkspaceId,
    workspaceId,
  ]);

  const connectMutation = useMutation({
    mutationFn: async (environment: SalesforceEnvironment) => {
      if (!workspaceId) {
        throw new Error("Select a workspace before connecting Salesforce.");
      }
      return beginSalesforceConnect(workspaceId, environment);
    },
    onSuccess: (data) => {
      window.location.assign(data.authorizationUrl);
    },
  });

  const connectError =
    connectMutation.error instanceof ApiClientError
      ? connectMutation.error.message
      : connectMutation.error instanceof Error
        ? connectMutation.error.message
        : null;

  if (finishingOAuth) {
    return (
      <div className="mx-auto flex min-h-[420px] w-full max-w-xl flex-col items-center justify-center gap-3 text-center">
        <Loader2 className="size-8 animate-spin text-teal-700" aria-hidden />
        <p className="text-sm text-zinc-600">
          Loading your Salesforce connection details…
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col items-center px-4 pb-10 pt-2">
      <button
        type="button"
        onClick={() => router.push("/settings?tab=connections")}
        className="mb-8 self-start text-sm font-medium text-teal-700 hover:underline"
      >
        ← Back to connections
      </button>

      {oauthError ? (
        <Alert variant="destructive" className="mb-6 w-full text-left">
          {oauthError}
        </Alert>
      ) : null}
      {!hasWorkspace ? (
        <Alert className="w-full">
          Create a workspace under{" "}
          <button
            type="button"
            className="font-medium text-teal-700 underline"
            onClick={() => router.push("/settings?tab=general")}
          >
            Workspace settings → General
          </button>{" "}
          before connecting Salesforce.
        </Alert>
      ) : (
        <div className="flex w-full flex-col items-center text-center">
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
            Hi {firstName}, welcome to TekziIQ
          </h1>

          <SalesforceLogoTile size="lg" className="mt-10" />

          <p className="mt-10 max-w-md text-base leading-relaxed text-zinc-600">
            Connect your Salesforce to get a full picture of it in minutes.
          </p>

          <Button
            type="button"
            className={cn(
              addConnectionButtonClass,
              "mt-10 h-11 w-full max-w-sm px-6 text-base",
            )}
            disabled={
              !workspaceReady || limitReached || connectMutation.isPending
            }
            onClick={() => connectMutation.mutate("sandbox")}
          >
            {connectMutation.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : null}
            Connect Salesforce
          </Button>

          <button
            type="button"
            className="mt-4 text-sm font-medium text-zinc-500 hover:text-zinc-800 disabled:opacity-50"
            disabled={
              !workspaceReady || limitReached || connectMutation.isPending
            }
            onClick={() => connectMutation.mutate("production")}
          >
            Connect a production org instead
          </button>

          {connectError ? (
            <Alert
              variant="destructive"
              className="mt-6 w-full max-w-sm text-left"
            >
              {connectError}
            </Alert>
          ) : null}

          {limitReached ? (
            <div className="mt-6 w-full max-w-sm">
              <ConnectionLimitWarning
                connectionCount={activeConnectionCount}
                connectionLimit={connectionLimit}
              />
            </div>
          ) : null}

          <p className="mx-auto mt-10 flex max-w-lg items-start gap-2 text-left text-sm leading-relaxed text-zinc-500">
            <Shield
              className="mt-0.5 size-4 shrink-0 text-zinc-400"
              aria-hidden
            />
            On connecting your Salesforce to TekziIQ, we only access your
            Salesforce metadata, which would also be encrypted for better
            security.
          </p>
        </div>
      )}
    </div>
  );
}

function ConnectionLimitWarning({
  connectionCount,
  connectionLimit,
}: {
  connectionCount: number;
  connectionLimit: number;
}) {
  return (
    <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-left text-sm text-amber-950">
      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" />
      <p>
        Connection limit reached ({connectionCount}/{connectionLimit}). Please
        upgrade your plan to add more connections.
      </p>
    </div>
  );
}
