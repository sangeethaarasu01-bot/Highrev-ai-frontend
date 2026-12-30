import type { ReactNode } from "react";
import { screen, waitFor } from "@testing-library/dom";
import { cleanup, render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CreateProjectForm } from "@/components/projects/create-project-form";
import * as projectsApi from "@/lib/api/projects";

const routerPush = vi.fn();
const showToast = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: routerPush }),
}));

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ showToast }),
}));

vi.mock("@/lib/api/projects", () => ({
  createProject: vi.fn(),
}));

function renderWithClient(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe("CreateProjectForm", () => {
  beforeEach(() => {
    cleanup();
    routerPush.mockReset();
    showToast.mockReset();
    vi.mocked(projectsApi.createProject).mockReset();
  });

  it("keeps Next disabled until a project name is entered", async () => {
    const user = userEvent.setup();
    renderWithClient(<CreateProjectForm workspaceId="ws-1" />);

    const nextButton = screen.getByRole("button", { name: /next: confirm user stories/i });
    expect(nextButton).toBeDisabled();

    await user.type(screen.getByLabelText(/project name/i), "CPQ Rollout");
    expect(nextButton).toBeEnabled();
  });

  it("validates project prompt", async () => {
    const user = userEvent.setup();
    renderWithClient(<CreateProjectForm workspaceId="ws-1" />);

    await user.type(screen.getByLabelText(/project name/i), "CPQ Rollout");
    await user.click(screen.getByRole("button", { name: /next: confirm user stories/i }));

    expect(await screen.findByText(/project prompt is required/i)).toBeInTheDocument();
    expect(projectsApi.createProject).not.toHaveBeenCalled();
  });

  it("submits a project and shows a loading state", async () => {
    const user = userEvent.setup();
    let resolveCreate: ((value: { project: never }) => void) | undefined;
    vi.mocked(projectsApi.createProject).mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveCreate = resolve as (value: { project: never }) => void;
        }),
    );

    renderWithClient(<CreateProjectForm workspaceId="ws-1" />);
    await user.type(screen.getByLabelText(/project name/i), "  CPQ Rollout  ");
    await user.type(
      screen.getByLabelText(/project prompt/i),
      "  Implement CPQ for subscriptions.  ",
    );
    await user.upload(
      screen.getByLabelText(/upload relevant documents/i),
      new File(["pdf"], "brief.pdf", { type: "application/pdf" }),
    );

    await user.click(screen.getByRole("button", { name: /next: confirm user stories/i }));

    expect(await screen.findByRole("button", { name: /creating/i })).toBeDisabled();

    resolveCreate?.({ project: null as never });
    await waitFor(() =>
      expect(projectsApi.createProject).toHaveBeenCalledWith(
        expect.objectContaining({
          workspaceId: "ws-1",
          projectName: "CPQ Rollout",
          projectPrompt: "Implement CPQ for subscriptions.",
        }),
      ),
    );
  });

  it("shows backend errors and does not navigate", async () => {
    const user = userEvent.setup();
    vi.mocked(projectsApi.createProject).mockRejectedValue(
      new (await import("@/lib/api-client")).ApiClientError("Workspace is required"),
    );

    renderWithClient(<CreateProjectForm workspaceId="ws-1" />);
    await user.type(screen.getByLabelText(/project name/i), "CPQ Rollout");
    await user.type(
      screen.getByLabelText(/project prompt/i),
      "Implement CPQ for subscriptions.",
    );
    await user.click(screen.getByRole("button", { name: /next: confirm user stories/i }));

    expect(await screen.findByText(/workspace is required/i)).toBeInTheDocument();
    expect(routerPush).not.toHaveBeenCalled();
  });

  it("navigates home after a successful create", async () => {
    const user = userEvent.setup();
    vi.mocked(projectsApi.createProject).mockResolvedValue({
      project: {
        id: "p1",
        workspaceId: "ws-1",
        projectName: "CPQ Rollout",
        projectPrompt: "Implement CPQ",
        status: "active",
        documents: [],
        documentCount: 0,
        createdBy: { id: "u1", fullName: "Ada" },
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
    });

    renderWithClient(<CreateProjectForm workspaceId="ws-1" />);
    await user.type(screen.getByLabelText(/project name/i), "CPQ Rollout");
    await user.type(screen.getByLabelText(/project prompt/i), "Implement CPQ");
    await user.click(screen.getByRole("button", { name: /next: confirm user stories/i }));

    await waitFor(() => expect(routerPush).toHaveBeenCalledWith("/projects/p1"));
    expect(showToast).toHaveBeenCalledWith(
      expect.objectContaining({ title: "Project created", variant: "success" }),
    );
  });

  it("returns to the projects list from Close", async () => {
    const user = userEvent.setup();
    renderWithClient(<CreateProjectForm workspaceId="ws-1" />);
    await user.click(screen.getByRole("button", { name: /^close$/i }));
    expect(routerPush).toHaveBeenCalledWith("/projects");
    expect(projectsApi.createProject).not.toHaveBeenCalled();
  });
});
