import type { ReactNode } from "react";
import { screen } from "@testing-library/dom";
import { cleanup, render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ProjectsListClient } from "@/components/projects/projects-list-client";
import { ApiClientError } from "@/lib/api-client";
import type { PublicProject } from "@/lib/api/types";
import * as projectsApi from "@/lib/api/projects";

vi.mock("@/hooks/use-workspace-context", () => ({
  useWorkspaceContext: () => ({
    authLoading: false,
    workspaceId: "ws-1",
    profile: {
      workspaces: [{ workspaceId: "ws-1" }],
    },
  }),
}));

vi.mock("@/lib/api/projects", () => ({
  listProjects: vi.fn(),
  fetchProject: vi.fn(),
  deleteProject: vi.fn(),
  addProjectDocuments: vi.fn(),
  removeProjectDocument: vi.fn(),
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

const sampleProject: PublicProject = {
  id: "p1",
  workspaceId: "ws-1",
  projectName: "CPQ Rollout",
  projectPrompt: "Implement CPQ",
  status: "active",
  documents: [],
  documentCount: 2,
  createdBy: { id: "u1", fullName: "Ada Lovelace" },
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("ProjectsListClient", () => {
  beforeEach(() => {
    cleanup();
    vi.mocked(projectsApi.listProjects).mockReset();
  });

  it("shows a loading state", () => {
    vi.mocked(projectsApi.listProjects).mockImplementation(() => new Promise(() => undefined));
    renderWithClient(<ProjectsListClient />);
    expect(screen.getByText(/loading projects/i)).toBeInTheDocument();
  });

  it("shows an empty state", async () => {
    vi.mocked(projectsApi.listProjects).mockResolvedValue({
      projects: [],
      pagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
    });
    renderWithClient(<ProjectsListClient />);
    expect(await screen.findByText(/no projects yet/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /^create project$/i })).toBeInTheDocument();
  });

  it("shows an error state", async () => {
    vi.mocked(projectsApi.listProjects).mockRejectedValue(
      new ApiClientError("Unable to load projects"),
    );
    renderWithClient(<ProjectsListClient />);
    expect(await screen.findByText(/unable to load projects/i)).toBeInTheDocument();
  });

  it("renders project cards and opens view details from the menu", async () => {
    const user = userEvent.setup();
    vi.mocked(projectsApi.listProjects).mockResolvedValue({
      projects: [sampleProject],
      pagination: { page: 1, limit: 20, total: 1, totalPages: 1 },
    });
    vi.mocked(projectsApi.fetchProject).mockResolvedValue({ project: sampleProject });
    renderWithClient(<ProjectsListClient />);
    expect(await screen.findByText("CPQ Rollout")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /open project cpq rollout/i })).toHaveAttribute(
      "href",
      "/projects/p1",
    );
    expect(screen.getByText(/2 documents/i)).toBeInTheDocument();
    expect(screen.getByText("0% completed")).toBeInTheDocument();
    expect(screen.getByLabelText("Created by Ada Lovelace")).toHaveTextContent("A");
    expect(screen.getByRole("progressbar", { name: /cpq rollout 0% completed/i })).toHaveAttribute(
      "aria-valuenow",
      "0",
    );

    await user.click(screen.getByRole("button", { name: /open actions for cpq rollout/i }));
    expect(screen.getByRole("button", { name: /view details/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^delete$/i })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /view details/i }));
    expect(await screen.findByRole("heading", { name: /project details/i })).toBeInTheDocument();
    expect(screen.getByDisplayValue("CPQ Rollout")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Implement CPQ")).toBeInTheDocument();
  });

  it("shows a full progress bar for archived projects", async () => {
    vi.mocked(projectsApi.listProjects).mockResolvedValue({
      projects: [{ ...sampleProject, status: "archived" }],
      pagination: { page: 1, limit: 20, total: 1, totalPages: 1 },
    });
    renderWithClient(<ProjectsListClient />);
    expect(await screen.findByText("100% completed")).toBeInTheDocument();
    expect(
      screen.getByRole("progressbar", { name: /cpq rollout 100% completed/i }),
    ).toHaveAttribute("aria-valuenow", "100");
  });
});
