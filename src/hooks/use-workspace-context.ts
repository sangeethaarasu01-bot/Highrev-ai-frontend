"use client";

import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchSalesforceConnections } from "@/lib/api/salesforce";
import { useAppContextStore } from "@/stores/app-context-store";
import { useAuthMe } from "@/hooks/use-auth";

export function useWorkspaceContext() {
  const queryClient = useQueryClient();
  const { data: profile, isLoading: authLoading } = useAuthMe();
  const workspaceId = useAppContextStore((s) => s.workspaceId);
  const salesforceConnectionId = useAppContextStore((s) => s.salesforceConnectionId);
  const setWorkspaceId = useAppContextStore((s) => s.setWorkspaceId);
  const setSalesforceConnectionId = useAppContextStore((s) => s.setSalesforceConnectionId);

  useEffect(() => {
    if (!profile) {
      return;
    }

    if (profile.workspaces.length === 0) {
      if (workspaceId) {
        setWorkspaceId(null);
      }
      return;
    }

    const storedValid = profile.workspaces.some((w) => w.workspaceId === workspaceId);
    if (!workspaceId || !storedValid) {
      setWorkspaceId(profile.workspaces[0]?.workspaceId ?? null);
    }
  }, [profile, setWorkspaceId, workspaceId]);

  useEffect(() => {
    if (!workspaceId) {
      return;
    }
    void queryClient.invalidateQueries({
      queryKey: ["salesforce", "connections", workspaceId],
    });
  }, [queryClient, workspaceId]);

  const connectionsQuery = useQuery({
    queryKey: ["salesforce", "connections", workspaceId],
    queryFn: () => fetchSalesforceConnections(workspaceId!),
    enabled: Boolean(workspaceId),
  });

  useEffect(() => {
    const connections = connectionsQuery.data?.connections ?? [];
    if (connections.length === 0) {
      if (salesforceConnectionId) {
        setSalesforceConnectionId(null);
      }
      return;
    }

    const selectedValid = connections.some((c) => c.id === salesforceConnectionId);
    if (!salesforceConnectionId || !selectedValid) {
      const active =
        connections.find((c) => c.connectionStatus === "active") ?? connections[0];
      if (active) {
        setSalesforceConnectionId(active.id);
      }
    }
  }, [
    connectionsQuery.data?.connections,
    salesforceConnectionId,
    setSalesforceConnectionId,
  ]);

  const workspaces = profile?.workspaces ?? [];
  const activeWorkspace = workspaces.find((w) => w.workspaceId === workspaceId);
  const connections = connectionsQuery.data?.connections ?? [];
  const activeConnection = connections.find((c) => c.id === salesforceConnectionId);

  return {
    authLoading,
    profile,
    workspaceId,
    activeWorkspace,
    workspaces,
    setWorkspaceId,
    salesforceConnectionId,
    setSalesforceConnectionId,
    connections,
    activeConnection,
    connectionsLoading: connectionsQuery.isLoading,
    connectionsError: connectionsQuery.error,
    refetchConnections: connectionsQuery.refetch,
  };
}