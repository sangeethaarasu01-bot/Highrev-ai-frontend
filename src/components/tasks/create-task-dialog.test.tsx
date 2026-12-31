import type { ReactNode } from "react";
import { screen, waitFor } from "@testing-library/dom";
import { cleanup, render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CreateTaskDialog } from "@/components/tasks/create-task-dialog";
import * as tasksApi from "@/lib/api/tasks";

const showToast = vi.fn();

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ showToast }),
}));

vi.mock("@/lib/api/tasks", () => ({
  createTask: vi.fn(),
}));

function renderWithClient(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe("CreateTaskDialog", () => {
  beforeEach(() => {
    cleanup();
    showToast.mockReset();
    vi.mocked(tasksApi.createTask).mockReset();
  });

  it("does not include a Connect Jira field", () => {
    renderWithClient(
      <CreateTaskDialog workspaceId="ws-1" salesforceConnectionId="sf-1" onClose={vi.fn()} />,
    );
    expect(screen.queryByText(/jira/i)).not.toBeInTheDocument();
    expect(screen.getByLabelText(/task title/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/task prompt/i)).toBeInTheDocument();
  });

  it("creates a task from title, prompt, and documents", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    vi.mocked(tasksApi.createTask).mockResolvedValue({
      task: {
        id: "t1",
        workspaceId: "ws-1",
        title: "Deploy Email Preferences",
        prompt: "Move site config to UAT 2.",
        status: "draft",
        statusLabel: "Draft",
        source: "Manual",
        documents: [],
        documentCount: 0,
        salesforceConnectionId: "sf-1",
        organizationName: "Dev",
        createdBy: { id: "u1", fullName: "Stacy" },
        updatedBy: { id: "u1", fullName: "Stacy" },
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
    });

    renderWithClient(
      <CreateTaskDialog workspaceId="ws-1" salesforceConnectionId="sf-1" onClose={onClose} />,
    );

    await user.type(screen.getByLabelText(/task title/i), "Deploy Email Preferences");
    await user.type(screen.getByLabelText(/task prompt/i), "Move site config to UAT 2.");
    await user.click(screen.getByRole("button", { name: /add task/i }));

    await waitFor(() => {
      expect(tasksApi.createTask).toHaveBeenCalledWith(
        expect.objectContaining({
          workspaceId: "ws-1",
          title: "Deploy Email Preferences",
          prompt: "Move site config to UAT 2.",
          salesforceConnectionId: "sf-1",
        }),
      );
    });
    expect(onClose).toHaveBeenCalled();
  });
});
