import type { ReactNode } from "react";
import { screen } from "@testing-library/dom";
import { cleanup, render } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi, beforeEach } from "vitest";
import type { PublicSalesforceConnection } from "@/lib/api/types";
import { SalesforceOrganizationsClient } from "@/app/(app)/integrations/salesforce/salesforce-organizations-client";

const workspaceContextState: {
  workspaceId: string | null;
  connections: PublicSalesforceConnection[];
  connectionsLoading: boolean;
} = {
  workspaceId: "ws-1",
  connections: [],
  connectionsLoading: false,
};

vi.mock("@/hooks/use-workspace-context", () => ({
  useWorkspaceContext: () => ({
  workspaceId: workspaceContextState.workspaceId,
  connections: workspaceContextState.connections,
  connectionsLoading: workspaceContextState.connectionsLoading,
  refetchConnections: vi.fn(),
  }),
}));

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@/lib/api/salesforce", () => ({
  beginSalesforceConnect: vi.fn(),
  validateSalesforceConnection: vi.fn(),
  refreshSalesforceConnection: vi.fn(),
  disconnectSalesforceConnection: vi.fn(),
}));

function renderWithQuery(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

const connection: PublicSalesforceConnection = {
  id: "conn-1",
  workspaceId: "ws-1",
  connectedBy: "user-1",
  salesforceOrgId: "00DMOCKORG",
  salesforceUserId: "005MOCK",
  organizationName: "Demo Org",
  username: "demo@example.com",
  instanceUrl: "https://example.my.salesforce.com",
  connectionStatus: "active",
  environment: "production",
  lastConnectedAt: "2026-01-01T00:00:00.000Z",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("SalesforceOrganizationsClient", () => {
  beforeEach(() => {
    cleanup();
    workspaceContextState.workspaceId = "ws-1";
    workspaceContextState.connections = [];
    workspaceContextState.connectionsLoading = false;
  });

  it("shows empty state when no connections exist", () => {
    renderWithQuery(<SalesforceOrganizationsClient />);
    expect(screen.getByText(/no salesforce organizations connected/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /connect production/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /connect sandbox/i })).toBeInTheDocument();
  });

  it("renders connected organization details", () => {
    workspaceContextState.connections = [connection];
    renderWithQuery(<SalesforceOrganizationsClient />);

    expect(screen.getByText("Demo Org")).toBeInTheDocument();
    expect(screen.getByText(/Org ID 00DMOCKORG/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /validate/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /refresh/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /disconnect/i })).toBeInTheDocument();
  });

  it("alerts when workspace is unavailable", () => {
    workspaceContextState.workspaceId = null;
    renderWithQuery(<SalesforceOrganizationsClient />);
    expect(screen.getByText(/no workspace available/i)).toBeInTheDocument();
  });

  it("shows loading state", () => {
    workspaceContextState.connectionsLoading = true;
    renderWithQuery(<SalesforceOrganizationsClient />);
    expect(screen.getByText(/loading connections/i)).toBeInTheDocument();
  });

});