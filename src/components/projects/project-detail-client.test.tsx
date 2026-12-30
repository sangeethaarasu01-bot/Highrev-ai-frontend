import type { ReactNode } from "react";
import { screen, waitFor, within } from "@testing-library/dom";
import { cleanup, render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ProjectDetailClient } from "@/components/projects/project-detail-client";
import { UserStoryDetailClient } from "@/components/projects/user-story-detail-client";
import * as codeApi from "@/lib/api/code-generation";
import * as analysisApi from "@/lib/api/project-analysis";
import * as projectsApi from "@/lib/api/projects";
import type {
  PublicProject,
  PublicRequirementAnalysisJob,
  PublicStoryGenerationJob,
  PublicUserStory,
} from "@/lib/api/types";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ showToast: vi.fn() }) }));
vi.mock("@/hooks/use-workspace-context", () => ({
  useWorkspaceContext: () => ({
    authLoading: false,
    workspaceId: "ws-1",
    profile: { workspaces: [{ workspaceId: "ws-1" }] },
  }),
}));
vi.mock("@/lib/api/projects");
vi.mock("@/lib/api/project-analysis");
vi.mock("@/lib/api/code-generation");

const scope = { workspaceId: "ws-1", projectId: "p1" };

const project: PublicProject = {
  id: "p1",
  workspaceId: "ws-1",
  projectName: "CPQ Rollout",
  projectPrompt: "Implement CPQ",
  status: "active",
  documents: [],
  documentCount: 0,
  createdBy: { id: "u1", fullName: "Ada Lovelace" },
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const story: PublicUserStory = {
  id: "s1",
  projectId: "p1",
  storyId: "US-001",
  title: "Create a quote",
  description: "Allow quotes.",
  userRole: "Sales Rep",
  statement: "As a Sales Rep, I want a quote.",
  acceptanceCriteria: ["Quote is created"],
  priority: "High",
  relatedRequirements: ["BR-001"],
  dependencies: [],
  salesforceComponents: [],
  assumptions: [],
  status: "draft",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const analysis = {
  id: "a1",
  status: "completed",
  result: {
    businessRequirements: [{ id: "BR-001", title: "Quoting", description: "Need quotes" }],
    functionalRequirements: [],
    nonFunctionalRequirements: [],
    businessRules: [],
    userRoles: [],
    salesforceObjects: [],
    integrations: [],
    technicalConstraints: [],
    missingInformation: [],
    clarificationQuestions: [],
    assumptions: [],
  },
} as unknown as PublicRequirementAnalysisJob;

function renderWithClient(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

beforeEach(() => {
  cleanup();
  vi.resetAllMocks();
  vi.mocked(projectsApi.fetchProject).mockResolvedValue({ project });
  vi.mocked(analysisApi.getDocumentProcessing).mockResolvedValue({
    status: "completed",
    documents: [],
  });
  vi.mocked(analysisApi.getRequirementAnalysis).mockResolvedValue({ job: analysis });
  vi.mocked(analysisApi.getStoryGeneration).mockResolvedValue({ job: null });
  vi.mocked(analysisApi.listUserStories).mockResolvedValue({ stories: [story] });
  vi.mocked(analysisApi.listTechnicalDesigns).mockResolvedValue({ designs: [] });
  vi.mocked(analysisApi.getTechnicalDesignGeneration).mockResolvedValue({ job: null });
  vi.mocked(codeApi.listGeneratedArtifacts).mockResolvedValue({ artifacts: [] });
});

describe("ProjectDetailClient", () => {
  it("groups stories by feature and links to the story page", async () => {
    const user = userEvent.setup();
    renderWithClient(<ProjectDetailClient projectId="p1" />);

    const group = await screen.findByRole("button", { name: /feature: quoting/i });
    expect(screen.getByText("Needs review")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open Create a quote" })).toHaveAttribute(
      "href",
      "/projects/p1/user-stories/s1",
    );

    await user.click(group);
    expect(screen.queryByText(story.statement)).not.toBeInTheDocument();
  });

  it("approves a story from the row menu", async () => {
    const user = userEvent.setup();
    vi.mocked(analysisApi.reviewUserStory).mockResolvedValue({ story });
    renderWithClient(<ProjectDetailClient projectId="p1" />);

    await user.click(await screen.findByRole("button", { name: "Actions for US-001" }));
    await user.click(screen.getByRole("menuitem", { name: "Approve" }));
    await waitFor(() =>
      expect(analysisApi.reviewUserStory).toHaveBeenCalledWith(scope, "s1", "approve"),
    );
  });

  it("runs analysis and story generation from the empty state", async () => {
    const user = userEvent.setup();
    vi.mocked(analysisApi.listUserStories).mockResolvedValue({ stories: [] });
    vi.mocked(analysisApi.startDocumentProcessing).mockResolvedValue({
      status: "completed",
      documents: [],
    });
    vi.mocked(analysisApi.startRequirementAnalysis).mockResolvedValue({ job: analysis });
    vi.mocked(analysisApi.generateUserStories).mockImplementation(async () => {
      vi.mocked(analysisApi.listUserStories).mockResolvedValue({ stories: [story] });
      return {
        job: { id: "g1", status: "completed", storyCount: 1 } as PublicStoryGenerationJob,
      };
    });
    renderWithClient(<ProjectDetailClient projectId="p1" />);

    await user.click(await screen.findByRole("button", { name: /generate user stories/i }));
    expect(await screen.findByText("Create a quote")).toBeInTheDocument();
    expect(analysisApi.generateUserStories).toHaveBeenCalledWith(scope, false);
  });

  it("validates and adds a manual story", async () => {
    const user = userEvent.setup();
    vi.mocked(analysisApi.createUserStory).mockResolvedValue({ story });
    renderWithClient(<ProjectDetailClient projectId="p1" />);

    await user.click(await screen.findByRole("button", { name: /add user story/i }));
    const dialog = within(screen.getByRole("dialog"));
    await user.click(dialog.getByRole("button", { name: "Add story" }));
    expect(dialog.getByRole("alert")).toHaveTextContent("Enter a title.");

    await user.type(dialog.getByLabelText("Title"), "New");
    await user.type(dialog.getByLabelText("User role"), "Rep");
    await user.type(dialog.getByLabelText("User story statement"), "As a Rep");
    await user.type(dialog.getByLabelText("Description"), "Desc");
    await user.type(dialog.getByLabelText(/acceptance criteria/i), "One{Enter}Two");
    await user.click(dialog.getByRole("button", { name: "Add story" }));

    await waitFor(() =>
      expect(analysisApi.createUserStory).toHaveBeenCalledWith(
        scope,
        expect.objectContaining({ title: "New", acceptanceCriteria: ["One", "Two"] }),
      ),
    );
  });
});

describe("UserStoryDetailClient", () => {
  it("shows the workflow tabs and saves edits before approving", async () => {
    const user = userEvent.setup();
    vi.mocked(analysisApi.updateUserStory).mockResolvedValue({ story });
    vi.mocked(analysisApi.reviewUserStory).mockResolvedValue({ story });
    renderWithClient(<UserStoryDetailClient projectId="p1" storyId="s1" />);

    const title = await screen.findByLabelText("Title");
    for (const name of ["Documents", "Requirement Analysis", "Technical Design", "Generated Code"]) {
      expect(screen.getByRole("button", { name })).toBeInTheDocument();
    }

    await user.type(title, " now");
    await user.click(screen.getByRole("button", { name: "Save and approve" }));
    await waitFor(() =>
      expect(analysisApi.reviewUserStory).toHaveBeenCalledWith(scope, "s1", "approve"),
    );
    expect(analysisApi.updateUserStory).toHaveBeenCalledWith(
      scope,
      "s1",
      expect.objectContaining({ title: "Create a quote now" }),
    );
  });

  it("generates a technical design only for the opened story", async () => {
    const user = userEvent.setup();
    vi.mocked(analysisApi.listUserStories).mockResolvedValue({
      stories: [{ ...story, status: "approved" }],
    });
    renderWithClient(<UserStoryDetailClient projectId="p1" storyId="s1" />);

    await user.click(await screen.findByRole("button", { name: "Technical Design" }));
    await user.click(screen.getByRole("button", { name: "Generate technical design" }));
    await waitFor(() =>
      expect(analysisApi.startTechnicalDesignGeneration).toHaveBeenCalledWith(scope, "s1"),
    );
  });

  it("reports a missing story", async () => {
    renderWithClient(<UserStoryDetailClient projectId="p1" storyId="missing" />);
    expect(await screen.findByText("User story not found")).toBeInTheDocument();
  });
});
