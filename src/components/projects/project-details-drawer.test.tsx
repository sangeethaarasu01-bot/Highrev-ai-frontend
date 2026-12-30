import type { ReactNode } from "react";
import { screen } from "@testing-library/dom";
import { cleanup, render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ProjectDetailsDrawer } from "@/components/projects/project-details-drawer";
import type { PublicProject } from "@/lib/api/types";
import * as projectsApi from "@/lib/api/projects";

vi.mock("@/lib/api/projects", () => ({
  fetchProject: vi.fn(),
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
  projectName: "Enhance CONCOR Customer Support Agent",
  projectPrompt: "Build version 15 of CONCOR Customer Support Agent 2.",
  status: "active",
  documents: [
    {
      id: "d1",
      originalName: "conversation-transcript.md",
      mimeType: "text/plain",
      fileSize: 27_200,
      uploadedAt: "2026-01-01T00:00:00.000Z",
    },
  ],
  documentCount: 1,
  createdBy: { id: "u1", fullName: "Ada Lovelace" },
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("ProjectDetailsDrawer", () => {
  beforeEach(() => {
    cleanup();
    vi.mocked(projectsApi.fetchProject).mockResolvedValue({ project: sampleProject });
    vi.mocked(projectsApi.addProjectDocuments).mockReset();
    vi.mocked(projectsApi.removeProjectDocument).mockReset();
  });

  it("shows project name, files, and description", async () => {
    renderWithClient(
      <ProjectDetailsDrawer
        workspaceId="ws-1"
        project={sampleProject}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByRole("heading", { name: /project details/i })).toBeInTheDocument();
    expect(screen.getByDisplayValue(sampleProject.projectName)).toBeInTheDocument();
    expect(await screen.findByText(/conversation-transcript.md/i)).toBeInTheDocument();
    expect(screen.getByDisplayValue(sampleProject.projectPrompt)).toBeInTheDocument();
    expect(screen.getByText(/drag and drop or/i)).toBeInTheDocument();
  });

  it("closes from the header button", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    renderWithClient(
      <ProjectDetailsDrawer
        workspaceId="ws-1"
        project={sampleProject}
        onClose={onClose}
      />,
    );

    await user.click(screen.getByRole("button", { name: /^close$/i }));
    expect(onClose).toHaveBeenCalled();
  });
});
