import { apiDelete, apiGet, apiPost } from "@/lib/api/api-response";
import type {
  PublicSalesforceConnection,
  SalesforceEnvironment,
} from "@/lib/api/types";

export function fetchSalesforceConnections(
  workspaceId: string,
): Promise<{ connections: PublicSalesforceConnection[] }> {
  return apiGet<{ connections: PublicSalesforceConnection[] }>(
    "/salesforce/connections",
    { workspaceId },
  );
}

export function fetchSalesforceConnection(
  workspaceId: string,
  connectionId: string,
): Promise<{ connection: PublicSalesforceConnection }> {
  return apiGet<{ connection: PublicSalesforceConnection }>(
    `/salesforce/connections/${connectionId}`,
    { workspaceId },
  );
}

export type BeginSalesforceConnectInput = {
  workspaceId: string;
  environment: SalesforceEnvironment;
  connectionName?: string;
  instanceUrl?: string;
};

export function beginSalesforceConnect(
  input: BeginSalesforceConnectInput,
): Promise<{ authorizationUrl: string; state: string }> {
  const { workspaceId, environment, connectionName, instanceUrl } = input;
  const name = connectionName?.trim();
  const url = instanceUrl?.trim();
  if (name && url) {
    return apiPost<{ authorizationUrl: string; state: string }>(
      "/salesforce/connect",
      {
        workspaceId,
        environment,
        connectionName: name,
        instanceUrl: url,
      },
    );
  }
  return apiGet<{ authorizationUrl: string; state: string }>(
    "/salesforce/connect",
    { workspaceId, environment },
  );
}

export function validateSalesforceConnection(
  workspaceId: string,
  connectionId: string,
): Promise<{ connection: PublicSalesforceConnection }> {
  return apiPost<{ connection: PublicSalesforceConnection }>(
    `/salesforce/connections/${connectionId}/validate`,
    {},
    { workspaceId },
  );
}

export function refreshSalesforceConnection(
  workspaceId: string,
  connectionId: string,
): Promise<{ connection: PublicSalesforceConnection }> {
  return apiPost<{ connection: PublicSalesforceConnection }>(
    `/salesforce/connections/${connectionId}/refresh`,
    {},
    { workspaceId },
  );
}

export function disconnectSalesforceConnection(
  workspaceId: string,
  connectionId: string,
): Promise<{ disconnected: boolean }> {
  return apiDelete<{ disconnected: boolean }>(
    `/salesforce/connections/${connectionId}`,
    { workspaceId },
  );
}