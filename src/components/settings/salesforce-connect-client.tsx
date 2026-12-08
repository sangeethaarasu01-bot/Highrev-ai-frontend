"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  ChevronDown,
  Cloud,
  ExternalLink,
  Loader2,
} from "lucide-react";
import { ApiClientError } from "@/lib/api-client";
import {
  beginSalesforceConnect,
  fetchSalesforceConnection,
} from "@/lib/api/salesforce";
import type { SalesforceEnvironment } from "@/lib/api/types";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useWorkspaceContext } from "@/hooks/use-workspace-context";
import { useAppContextStore } from "@/stores/app-context-store";
import { cn } from "cn";
import {
  isDeveloperEditionInstanceUrl,
  normalizeSalesforceInstanceUrl,
} from "@/lib/salesforce-instance-url";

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

  const { workspaceId, connections, refetchConnections, workspaces } =
    useWorkspaceContext();
  const setWorkspaceId = useAppContextStore((s) => s.setWorkspaceId);
  const setSalesforceConnectionId = useAppContextStore(
    (s) => s.setSalesforceConnectionId,
  );

  const [connectionName, setConnectionName] = useState("");
  const [instanceUrl, setInstanceUrl] = useState("");
  const [environment, setEnvironment] =
    useState<SalesforceEnvironment>("sandbox");
  const [fieldErrors, setFieldErrors] = useState<{
    connectionName?: string;
    instanceUrl?: string;
  }>({});
  const [oauthError, setOauthError] = useState<string | null>(null);
  const [finishingOAuth, setFinishingOAuth] = useState(false);
  const [normalizedUrlHint, setNormalizedUrlHint] = useState<string | null>(
    null,
  );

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
          const label =
            connection.connectionLabel ?? connection.organizationName;
          successMessage = `${label} connected successfully.`;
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
    mutationFn: async () => {
      if (!workspaceId) {
        throw new Error("Select a workspace before connecting Salesforce.");
      }
      const normalized = normalizeSalesforceInstanceUrl(instanceUrl);
      if (!normalized.ok) {
        throw new Error(normalized.message);
      }
      return beginSalesforceConnect({
        workspaceId,
        environment,
        connectionName: connectionName.trim(),
        instanceUrl: normalized.url,
      });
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

  const validateForm = (): boolean => {
    const errors: { connectionName?: string; instanceUrl?: string } = {};
    const name = connectionName.trim();
    const url = instanceUrl.trim();

    if (name.length < 2) {
      errors.connectionName =
        "Enter a connection name (at least 2 characters).";
    }
    const normalized = normalizeSalesforceInstanceUrl(url);
    if (!normalized.ok) {
      errors.instanceUrl = normalized.message;
      setNormalizedUrlHint(null);
    } else {
      if (normalized.convertedFromLightning) {
        setInstanceUrl(normalized.url);
        setNormalizedUrlHint(
          `Using My Domain URL: ${normalized.url} (converted from Lightning address).`,
        );
      } else {
        setNormalizedUrlHint(null);
      }
      if (
        isDeveloperEditionInstanceUrl(normalized.url) &&
        environment === "sandbox"
      ) {
        errors.instanceUrl =
          "Developer Edition / trial orgs use Production login, not Sandbox. Select Production.";
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const devEditionHint = useMemo(() => {
    const normalized = normalizeSalesforceInstanceUrl(instanceUrl);
    if (!normalized.ok) {
      return null;
    }
    return isDeveloperEditionInstanceUrl(normalized.url)
      ? "Developer Edition org: keep Environment Type as Production (login.salesforce.com), not Sandbox."
      : null;
  }, [instanceUrl]);

  const onConnect = () => {
    if (!validateForm()) {
      return;
    }
    connectMutation.mutate();
  };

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
    <div className="mx-auto flex w-full max-w-xl flex-col px-4 pb-10 pt-2">
      <button
        type="button"
        onClick={() => router.push("/settings?tab=connections")}
        className="mb-6 self-start text-sm font-medium text-teal-700 hover:underline"
      >
        ← Back to connections
      </button>

      {oauthError ? (
        <Alert variant="destructive" className="mb-4 space-y-2">
          <p>{oauthError}</p>
          {oauthError.includes("OAUTH_APPROVAL_ERROR") ||
          oauthError.toLowerCase().includes("unexpected error") ? (
            <ul className="list-disc space-y-1 pl-5 text-sm font-normal">
              <li>
                Connected App must be created inside this OrgFarm org (same
                Consumer Key).
              </li>
              <li>
                Callback URL:{" "}
                <code className="text-xs">
                  http://localhost:5000/api/salesforce/callback
                </code>
              </li>
              <li>OAuth scopes on the app: api + refresh_token only.</li>
              <li>
                Permitted Users: All users may self-authorize (Manage → Edit
                Policies).
              </li>
              <li>
                Sign in as{" "}
                <strong>your Salesforce user</strong>, not your TekziIQ email.
              </li>
            </ul>
          ) : null}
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
        <div className="space-y-6">
          <div className="rounded-2xl border border-zinc-200 bg-zinc-50/90 p-6 shadow-sm sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="text-xl font-semibold text-zinc-900 sm:text-2xl">
                  Connect Salesforce
                </h1>
                <p className="mt-1 text-sm text-zinc-500">
                  Integrate your Salesforce organization with TekziIQ
                </p>
              </div>
              {/* <Badge className="border-0 bg-teal-100 text-xs font-semibold text-teal-800">
                Step 1 of 2
              </Badge> */}
            </div>

            <div className="mt-8 flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-white shadow-sm ring-1 ring-zinc-200">
                <Cloud className="size-5 text-sky-600" aria-hidden />
              </div>
              <div>
                <h2 className="text-base font-semibold text-zinc-900">
                  Salesforce Organization
                </h2>
                <p className="text-sm text-zinc-500">
                  Enter your Salesforce connection details
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-5">
              <Field
                id="connection-name"
                label="Connection Name"
                required
                error={fieldErrors.connectionName}
              >
                <Input
                  id="connection-name"
                  placeholder="e.g. My Development Org"
                  value={connectionName}
                  onChange={(e) => setConnectionName(e.target.value)}
                  className="h-11 border-zinc-200 bg-white"
                />
              </Field>

              <Field
                id="instance-url"
                label="Salesforce Organization URL"
                required
                error={fieldErrors.instanceUrl}
                hint="My Domain from Setup → My Domain (not the Lightning tab URL). OrgFarm / Developer Edition: use Production environment."
              >
                <div className="relative">
                  <Input
                    id="instance-url"
                    placeholder="https://your-domain.my.salesforce.com"
                    value={instanceUrl}
                    onChange={(e) => setInstanceUrl(e.target.value)}
                    className="h-11 border-zinc-200 bg-white pr-10"
                  />
                  <ExternalLink
                    className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-zinc-400"
                    aria-hidden
                  />
                </div>
              </Field>

              {normalizedUrlHint ? (
                <p className="text-xs text-teal-800">{normalizedUrlHint}</p>
              ) : null}

              {devEditionHint ? (
                <Alert className="border-sky-200 bg-sky-50 text-sky-950">
                  {devEditionHint}
                </Alert>
              ) : null}

              <Alert className="border-zinc-200 bg-white text-zinc-700">
                On the Salesforce login screen, sign in with your{" "}
                <strong>Salesforce org username</strong> (e.g. your @gmail.com
                admin user), not your TekziIQ / HighRev email.
              </Alert>

              <div className="space-y-2">
                <Label className="text-sm font-medium text-zinc-800">
                  Environment Type <span className="text-red-500">*</span>
                </Label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <EnvironmentCard
                    title="Sandbox"
                    description="Development / Testing"
                    selected={environment === "sandbox"}
                    onSelect={() => setEnvironment("sandbox")}
                  />
                  <EnvironmentCard
                    title="Production"
                    description="Live Salesforce Org"
                    selected={environment === "production"}
                    onSelect={() => setEnvironment("production")}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-medium text-zinc-800">
                  Authentication Method
                </Label>
                <div className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white px-4 py-3">
                  <div>
                    <p className="text-sm font-semibold text-zinc-900">
                      OAuth 2.0
                    </p>
                    <p className="text-xs text-zinc-500">
                      Securely authorize access through Salesforce login
                    </p>
                  </div>
                  <Badge className="border-0 bg-emerald-100 text-[10px] font-semibold uppercase tracking-wide text-emerald-800">
                    Recommended
                  </Badge>
                </div>
              </div>
            </div>

            <div className="mt-8 flex justify-center">
              <span className="flex size-9 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-400">
                <ChevronDown className="size-4" aria-hidden />
              </span>
            </div>

            <div className="mt-6 flex justify-end">
              <Button
                type="button"
                className="h-11 gap-2 rounded-lg bg-teal-700 px-5 text-white hover:bg-teal-800"
                disabled={
                  !workspaceReady || limitReached || connectMutation.isPending
                }
                onClick={onConnect}
              >
                {connectMutation.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <>
                    Connect to Salesforce
                    <ArrowRight className="size-4" />
                  </>
                )}
              </Button>
            </div>
          </div>

          {connectError ? (
            <Alert variant="destructive">{connectError}</Alert>
          ) : null}

          {limitReached ? (
            <ConnectionLimitWarning
              connectionCount={activeConnectionCount}
              connectionLimit={connectionLimit}
            />
          ) : null}
        </div>
      )}
    </div>
  );
}

function Field({
  id,
  label,
  required,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="text-sm font-medium text-zinc-800">
        {label}
        {required ? <span className="text-red-500"> *</span> : null}
      </Label>
      {children}
      {hint && !error ? <p className="text-xs text-zinc-500">{hint}</p> : null}
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </div>
  );
}

function EnvironmentCard({
  title,
  description,
  selected,
  onSelect,
}: {
  title: string;
  description: string;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "relative rounded-xl border bg-white p-4 text-left transition-shadow hover:shadow-sm",
        selected
          ? "border-teal-600 ring-2 ring-teal-600/20"
          : "border-zinc-200",
      )}
    >
      {selected ? (
        <Check
          className="absolute right-3 top-3 size-4 text-teal-700"
          aria-hidden
        />
      ) : null}
      <p className="text-sm font-semibold text-zinc-900">{title}</p>
      <p className="mt-0.5 text-xs text-zinc-500">{description}</p>
    </button>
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
