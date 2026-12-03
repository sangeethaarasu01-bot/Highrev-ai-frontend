import { screen, waitFor } from "@testing-library/dom";
import { cleanup, render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { WorkspaceSetupClient } from "@/components/workspace/workspace-setup-client";
import * as workspacesApi from "@/lib/api/workspaces";

vi.mock("@/lib/api/workspaces", () => ({
  createWorkspace: vi.fn(),
}));

vi.mock("@/stores/app-context-store", () => ({
  useAppContextStore: (selector: (state: { setWorkspaceId: (id: string) => void }) => unknown) =>
    selector({ setWorkspaceId: vi.fn() }),
}));

function renderWithClient(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe("WorkspaceSetupClient", () => {
  beforeEach(() => {
    cleanup();
    vi.mocked(workspacesApi.createWorkspace).mockReset();
  });

  it("shows validation for short names", async () => {
    const user = userEvent.setup();
    renderWithClient(<WorkspaceSetupClient />);

    await user.type(screen.getByLabelText(/workspace name/i), "A");
    await user.click(screen.getByRole("button", { name: /create workspace/i }));

    expect(await screen.findByText(/at least 2 characters/i)).toBeInTheDocument();
    expect(workspacesApi.createWorkspace).not.toHaveBeenCalled();
  });

  it("submits workspace creation", async () => {
    const user = userEvent.setup();
    vi.mocked(workspacesApi.createWorkspace).mockResolvedValue({
      workspace: {
        id: "w1",
        name: "RevOps",
        slug: "revops",
        description: "",
        ownerId: "u1",
        status: "active",
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
    });

    renderWithClient(<WorkspaceSetupClient />);

    await user.type(screen.getByLabelText(/workspace name/i), "RevOps");
    await user.click(screen.getByRole("button", { name: /create workspace/i }));

    await waitFor(() =>
      expect(workspacesApi.createWorkspace).toHaveBeenCalledWith({
        name: "RevOps",
        description: undefined,
      }),
    );
  });
});