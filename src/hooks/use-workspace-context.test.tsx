import { describe, expect, it, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useWorkspaceContext } from "@/hooks/use-workspace-context";
import * as authHooks from "@/hooks/use-auth";
import * as salesforceApi from "@/lib/api/salesforce";
import { useAppContextStore } from "@/stores/app-context-store";

vi.mock("@/hooks/use-auth", () => ({
  useAuthMe: vi.fn(),
}));

vi.mock("@/lib/api/salesforce", () => ({
  fetchSalesforceConnections: vi.fn(),
}));

function createWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}

describe("useWorkspaceContext", () => {
  beforeEach(() => {
    useAppContextStore.setState({
      workspaceId: "stale-workspace",
      salesforceConnectionId: null,
      sidebarCollapsed: false,
    });
    vi.mocked(salesforceApi.fetchSalesforceConnections).mockResolvedValue({
      connections: [],
    });
  });

  it("selects the first workspace when persisted id is invalid", async () => {
    vi.mocked(authHooks.useAuthMe).mockReturnValue({
      data: {
        user: {
          id: "u1",
          fullName: "User",
          email: "user@test.com",
          isActive: true,
          emailVerified: true,
          canChangePassword: true,
          createdAt: "",
          updatedAt: "",
        },
        workspaces: [
          {
            workspaceId: "w-valid",
            workspaceName: "Valid",
            workspaceSlug: "valid",
            workspaceStatus: "active",
            role: "owner",
            membershipStatus: "active",
            joinedAt: "",
          },
        ],
      },
      isLoading: false,
    } as unknown as ReturnType<typeof authHooks.useAuthMe>);

    const { result } = renderHook(() => useWorkspaceContext(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(useAppContextStore.getState().workspaceId).toBe("w-valid");
    });
    expect(result.current.activeWorkspace?.workspaceName).toBe("Valid");
  });

  it("clears workspace when user has none", async () => {
    vi.mocked(authHooks.useAuthMe).mockReturnValue({
      data: {
        user: {
          id: "u1",
          fullName: "User",
          email: "user@test.com",
          isActive: true,
          emailVerified: true,
          canChangePassword: true,
          createdAt: "",
          updatedAt: "",
        },
        workspaces: [],
      },
      isLoading: false,
    } as unknown as ReturnType<typeof authHooks.useAuthMe>);

    renderHook(() => useWorkspaceContext(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(useAppContextStore.getState().workspaceId).toBeNull();
    });
  });
});