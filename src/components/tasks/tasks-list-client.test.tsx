import type { ReactNode } from "react";
import { screen } from "@testing-library/dom";
import { cleanup, render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TasksListClient } from "@/components/tasks/tasks-list-client";
import type { PublicTask } from "@/lib/api/types";
import * as tasksApi from "@/lib/api/tasks";

vi.mock("@/hooks/use-workspace-context", () => ({
  useWorkspaceContext: () => ({
    authLoading: false,
    workspaceId: "ws-1",
    salesforceConnectionId: "sf-1",
    profile: {
      workspaces: [{ workspaceId: "ws-1" }],
    },
  }),
}));

vi.mock("@/lib/api/tasks", () => ({
  listTasks: vi.fn(),
  createTask: vi.fn(),
  deleteTask: vi.fn(),
}));

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ showToast: vi.fn() }),
}));

function renderWithClient(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

const sampleTask: PublicTask = {
  id: "t1",
  workspaceId: "ws-1",
  title: "Build Link Orphan Call Logs to Case after-save flow",
  prompt: "Create the after-save flow.",
  status: "testing",
  statusLabel: "Testing",
  source: "Auto-Link Call Log to Case Flow",
  documents: [],
  documentCount: 0,
  salesforceConnectionId: "sf-1",
  organizationName: "Dev",
  createdBy: { id: "u1", fullName: "Saravanan" },
  updatedBy: { id: "u1", fullName: "Saravanan" },
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("TasksListClient", () => {
  beforeEach(() => {
    cleanup();
    vi.mocked(tasksApi.listTasks).mockReset();
    vi.mocked(tasksApi.createTask).mockReset();
  });

  it("shows a loading state", () => {
    vi.mocked(tasksApi.listTasks).mockImplementation(() => new Promise(() => undefined));
    renderWithClient(<TasksListClient />);
    expect(screen.getByText(/loading tasks/i)).toBeInTheDocument();
  });

  it("shows an empty state", async () => {
    vi.mocked(tasksApi.listTasks).mockResolvedValue({
      tasks: [],
      pagination: { page: 1, limit: 50, total: 0, totalPages: 0 },
    });
    renderWithClient(<TasksListClient />);
    expect(await screen.findByText(/no tasks yet/i)).toBeInTheDocument();
  });

  it("renders task rows from the list", async () => {
    vi.mocked(tasksApi.listTasks).mockResolvedValue({
      tasks: [sampleTask],
      pagination: { page: 1, limit: 50, total: 1, totalPages: 1 },
    });
    renderWithClient(<TasksListClient />);
    expect(
      await screen.findByText("Build Link Orphan Call Logs to Case after-save flow"),
    ).toBeInTheDocument();
    expect(screen.getByText("Testing")).toBeInTheDocument();
    expect(screen.getByText("Auto-Link Call Log to Case Flow")).toBeInTheDocument();
    expect(screen.getByText("Saravanan")).toBeInTheDocument();
    expect(screen.getByText("Dev")).toBeInTheDocument();
  });

  it("opens the row actions menu with Delete", async () => {
    const user = userEvent.setup();
    vi.mocked(tasksApi.listTasks).mockResolvedValue({
      tasks: [sampleTask],
      pagination: { page: 1, limit: 50, total: 1, totalPages: 1 },
    });
    renderWithClient(<TasksListClient />);
    await screen.findByText("Build Link Orphan Call Logs to Case after-save flow");
    await user.click(
      screen.getByRole("button", {
        name: /actions for build link orphan call logs to case after-save flow/i,
      }),
    );
    expect(await screen.findByRole("menuitem", { name: /delete/i })).toBeInTheDocument();
  });

  it("opens the create task dialog without a Jira field", async () => {
    const user = userEvent.setup();
    vi.mocked(tasksApi.listTasks).mockResolvedValue({
      tasks: [],
      pagination: { page: 1, limit: 50, total: 0, totalPages: 0 },
    });
    renderWithClient(<TasksListClient />);
    await screen.findByText(/no tasks yet/i);
    await user.click(screen.getAllByRole("button", { name: /create new task/i })[0]!);
    expect(await screen.findByRole("dialog", { name: /create new task/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/task title/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/task prompt/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/relevant documents/i)).toBeInTheDocument();
    expect(screen.queryByText(/connect jira/i)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /add task/i })).toBeDisabled();
  });
});
