import type { ReactNode } from "react";
import { screen, waitFor, within } from "@testing-library/dom";
import { cleanup, render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ProjectDetailClient } from "@/components/projects/project-detail-client";
import { UserStoryDetailClient } from "@/components/projects/user-story-detail-client";
import * as codeApi from "@/lib/api/code-generation";
import * as deployApi from "@/lib/api/deployment";
import type { Deployment, DeploymentRun } from "@/lib/api/deployment";
import * as analysisApi from "@/lib/api/project-analysis";
import * as projectsApi from "@/lib/api/projects";
import type {
  PublicCodeGenerationJob,
  PublicGeneratedArtifact,
  PublicProject,
  PublicRequirementAnalysisJob,
  PublicStoryGenerationJob,
  PublicTechnicalDesign,
  PublicTechnicalDesignJob,
  PublicUserStory,
} from "@/lib/api/types";
import * as workspaceApi from "@/lib/api/story-workspace";
import type { StoryWorkspace } from "@/lib/api/story-workspace";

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
vi.mock("@/lib/api/story-workspace");
vi.mock("@/lib/api/deployment");

const workspace: StoryWorkspace = {
  tasks: {},
  chats: { design: [], code: [], records: [], tests: [] },
  records: [],
  tests: [],
};

const design = {
  id: "d1",
  userStoryId: "s1",
  version: 1,
  status: "draft",
  updatedAt: "2026-01-01T00:00:00.000Z",
  result: {
    storyTitle: "Create a quote",
    storyDescription: "Allow quotes.",
    components: [{ componentType: "apex_class", apiName: "QuoteService", existence: "proposed", reusable: false, rationale: "Logic" }],
    implementationApproach: { summary: "Use Apex.", whatNeedsToBeImplemented: "A service." },
    acceptanceCriteriaMappings: [],
    missingInformation: {},
    assumptions: [],
  },
} as unknown as PublicTechnicalDesign;

const codeJob = (status: string, extra: object = {}) =>
  ({ id: "j1", status, artifactCount: 0, updatedAt: new Date().toISOString(), ...extra }) as PublicCodeGenerationJob;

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
  vi.mocked(codeApi.getCodeGeneration).mockResolvedValue({ job: null });
  vi.mocked(codeApi.startCodeGeneration).mockResolvedValue({ job: codeJob("processing") });
  vi.mocked(workspaceApi.getStoryWorkspace).mockResolvedValue({ workspace });
  window.history.replaceState(null, "", "/");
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

  it("edits a story from the row menu", async () => {
    const user = userEvent.setup();
    vi.mocked(analysisApi.updateUserStory).mockResolvedValue({ story });
    renderWithClient(<ProjectDetailClient projectId="p1" />);

    await user.click(await screen.findByRole("button", { name: "Actions for US-001" }));
    await user.click(screen.getByRole("menuitem", { name: "Edit" }));
    await user.type(screen.getByLabelText("Title"), " now");
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() =>
      expect(analysisApi.updateUserStory).toHaveBeenCalledWith(
        scope,
        "s1",
        expect.objectContaining({ title: "Create a quote now" }),
      ),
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
  const ref = { scope, storyId: "s1" };
  const open = () => renderWithClient(<UserStoryDetailClient projectId="p1" storyId="s1" />);

  it("shows the four steps and approves a draft story before generating its design", async () => {
    const user = userEvent.setup();
    vi.mocked(analysisApi.reviewUserStory).mockResolvedValue({ story });
    vi.mocked(analysisApi.startTechnicalDesignGeneration).mockResolvedValue({
      job: { id: "j1", status: "processing" } as PublicTechnicalDesignJob,
    });
    open();

    const tabs = await screen.findAllByRole("tab");
    expect(tabs.map((tab) => tab.textContent)).toEqual([
      "1. Solution design",
      "2. Development output",
      "3. Data Records",
      "4. Automated testing",
    ]);
    expect(screen.getByRole("button", { name: "Approve Solution Design" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Approve and Generate Design" }));
    await waitFor(() =>
      expect(analysisApi.startTechnicalDesignGeneration).toHaveBeenCalledWith(scope, "s1"),
    );
    expect(analysisApi.reviewUserStory).toHaveBeenCalledWith(scope, "s1", "approve");
  });

  it("renders the design, chats with the assistant, and moves on after approval", async () => {
    const user = userEvent.setup();
    vi.mocked(analysisApi.listTechnicalDesigns).mockResolvedValue({ designs: [design] });
    vi.mocked(analysisApi.reviewTechnicalDesign).mockResolvedValue({ design });
    vi.mocked(workspaceApi.sendChatMessage).mockResolvedValue({
      workspace: {
        ...workspace,
        chats: {
          ...workspace.chats,
          design: [{ id: "m1", role: "assistant", content: "Done **now**", applied: true, createdAt: "" }],
        },
      },
    });
    open();

    expect(await screen.findByRole("heading", { name: "QuoteService (new)" })).toBeInTheDocument();
    await user.type(screen.getByLabelText("Message the assistant"), "Use a flow{Enter}");
    expect(await screen.findByText("Solution design updated")).toBeInTheDocument();
    expect(workspaceApi.sendChatMessage).toHaveBeenCalledWith(ref, {
      section: "design",
      message: "Use a flow",
      artifactId: undefined,
    });

    await user.click(screen.getByRole("button", { name: "Approve Solution Design" }));
    await waitFor(() =>
      expect(screen.getByRole("tab", { name: /Development output/ })).toHaveAttribute("aria-selected", "true"),
    );
    expect(analysisApi.reviewTechnicalDesign).toHaveBeenCalledWith(scope, "d1", "approve");
    expect(screen.queryByRole("button", { name: "Approve Solution Design" })).not.toBeInTheDocument();
  });

  it("stays on the design when approval fails", async () => {
    const user = userEvent.setup();
    vi.mocked(analysisApi.listTechnicalDesigns).mockResolvedValue({ designs: [design] });
    vi.mocked(analysisApi.reviewTechnicalDesign).mockRejectedValue(new Error("Approval failed"));
    open();

    await user.click(await screen.findByRole("button", { name: "Approve Solution Design" }));
    expect(await screen.findByText("Something went wrong. Please try again.")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Solution design/ })).toHaveAttribute("aria-selected", "true");
  });

  it("moves on from an already approved design", async () => {
    const user = userEvent.setup();
    vi.mocked(analysisApi.listTechnicalDesigns).mockResolvedValue({
      designs: [{ ...design, status: "approved" }],
    });
    open();

    await user.click(await screen.findByRole("button", { name: "Approve Solution Design" }));
    expect(screen.getByRole("tab", { name: /Development output/ })).toHaveAttribute("aria-selected", "true");
    expect(window.location.search).toBe("?tab=code");
    expect(analysisApi.reviewTechnicalDesign).not.toHaveBeenCalled();
  });

  it("locks an approved design until it is reopened", async () => {
    const user = userEvent.setup();
    vi.mocked(analysisApi.listTechnicalDesigns).mockResolvedValue({
      designs: [{ ...design, status: "approved" }],
    });
    vi.mocked(analysisApi.reviewTechnicalDesign).mockResolvedValue({ design });
    vi.mocked(workspaceApi.getStoryWorkspace).mockResolvedValue({
      workspace: { ...workspace, designReviewer: "Ada" },
    });
    open();

    expect(await screen.findByText("Solution design was approved by Ada")).toBeInTheDocument();
    expect(screen.queryByLabelText("Message the assistant")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Edit Solution Design" }));
    await waitFor(() =>
      expect(analysisApi.reviewTechnicalDesign).toHaveBeenCalledWith(scope, "d1", "reopen"),
    );
  });

  it("edits data records and filters tests", async () => {
    const user = userEvent.setup();
    const data: StoryWorkspace = {
      ...workspace,
      records: [{ id: "r1", objectApiName: "Quote", purpose: "Header", fields: ["Name"], rows: [["Q1"]] }],
      tests: [
        { id: "t1", title: "Happy path", category: "ui", criteria: "Works", status: "passed", steps: [{ title: "Open", description: "Open it", status: "passed" }] },
        { id: "t2", title: "Sad path", category: "api", criteria: "Fails", status: "failed", steps: [{ title: "Call", description: "Call it", status: "failed", detail: "Missing check" }] },
      ],
    };
    vi.mocked(analysisApi.listTechnicalDesigns).mockResolvedValue({
      designs: [{ ...design, status: "approved" }],
    });
    vi.mocked(workspaceApi.getStoryWorkspace).mockResolvedValue({ workspace: data });
    vi.mocked(workspaceApi.saveRecords).mockResolvedValue({ workspace: data });
    open();

    await user.click(await screen.findByRole("tab", { name: /Data Records/ }));
    await user.click(screen.getByRole("button", { name: "Edit" }));
    await user.type(screen.getByLabelText("Name row 1"), "x");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(workspaceApi.saveRecords).toHaveBeenCalledWith(ref, [{ ...data.records[0], rows: [["Q1x"]] }]),
    );

    await user.click(screen.getByRole("tab", { name: /Automated testing/ }));
    await user.click(screen.getByRole("button", { name: "Failed (1)" }));
    expect(screen.getByText("Missing check")).toBeInTheDocument();
    expect(screen.queryByText("Happy path")).not.toBeInTheDocument();
  });

  describe("development output", () => {
    const artifact = {
      id: "a1",
      userStoryId: "s1",
      category: "apex",
      kind: "apex_class",
      apiName: "QuoteService",
      fileName: "QuoteService.cls",
      packagePath: "force-app/main/default/classes/QuoteService.cls",
      language: "apex",
      action: "create",
      status: "draft",
      version: 1,
      dependencies: [],
      updatedAt: "2026-01-01T00:00:00.000Z",
      content: "public class QuoteService ",
    } as unknown as PublicGeneratedArtifact;
    const other = {
      ...artifact,
      id: "a2",
      apiName: "Zeta",
      fileName: "Zeta.cls",
      packagePath: "force-app/main/default/classes/Zeta.cls",
    };
    const ready: Deployment = {
      manifest: {
        path: "manifest/package.xml",
        xml: "<Package><version>59.0</version></Package>",
        apiVersion: "59.0",
        fingerprint: "fp",
        components: [{ type: "ApexClass", member: "QuoteService", modifies: false }],
        tests: [],
      },
      org: { id: "c1", name: "Dev", username: "a@b.c", environment: "sandbox", developerEdition: false },
      latest: null,
      history: [],
      document: null,
    };
    const run = (extra: Partial<DeploymentRun>): Deployment => {
      const latest: DeploymentRun = {
        id: "r1",
        mode: "validate",
        status: "succeeded",
        phase: "validating",
        fingerprint: "fp",
        connectionId: "c1",
        orgName: "Dev",
        environment: "sandbox",
        author: "Ada",
        componentCount: 1,
        problems: [],
        startedAt: "2026-01-01T00:00:00.000Z",
        finishedAt: "2026-01-01T00:01:00.000Z",
        ...extra,
      };
      return { ...ready, latest, history: [latest] };
    };
    const target = { connectionId: "c1", fingerprint: "fp" };

    beforeEach(() => {
      window.history.replaceState(null, "", "/?tab=code");
      vi.mocked(analysisApi.listTechnicalDesigns).mockResolvedValue({
        designs: [{ ...design, status: "approved" }],
      });
      vi.mocked(codeApi.listGeneratedArtifacts).mockResolvedValue({ artifacts: [artifact, other] });
      vi.mocked(codeApi.getGeneratedArtifact).mockImplementation(async (_scope, id) => ({
        artifact: id === "a2" ? other : artifact,
        versions: [],
      }));
      vi.mocked(deployApi.getDeployment).mockResolvedValue({ deployment: ready });
    });

    async function choose(user: ReturnType<typeof userEvent.setup>, name: string) {
      await screen.findByRole("button", { name: "package.xml" });
      await user.click(screen.getByRole("button", { name: "Deploy to Salesforce" }));
      await user.click(screen.getByRole("menuitem", { name }));
    }

    const unbuilt = (id: string) => {
      vi.mocked(codeApi.listGeneratedArtifacts).mockResolvedValue({ artifacts: [] });
      vi.mocked(analysisApi.listTechnicalDesigns).mockResolvedValue({
        designs: [
          {
            ...design,
            id,
            status: "approved",
            result: {
              ...design.result,
              components: [
                ...design.result.components,
                { componentType: "lwc", apiName: "quoteForm", existence: "proposed", reusable: false, rationale: "Capture input" },
              ],
            },
          },
        ],
      });
    };

    it("shows the planned file tree and starts generating on its own", async () => {
      const user = userEvent.setup();
      unbuilt("d-auto");
      vi.mocked(codeApi.startCodeGeneration).mockImplementation(async () => {
        vi.mocked(codeApi.getCodeGeneration).mockResolvedValue({ job: codeJob("processing") });
        return { job: codeJob("pending") };
      });
      open();

      const tree = within(await screen.findByRole("navigation", { name: "File tree" }));
      for (const name of ["force-app", "main", "default", "classes", "lwc", "quoteForm", "QuoteServiceTest.cls"]) {
        expect(tree.getByRole("button", { name })).toBeInTheDocument();
      }
      await user.click(tree.getByRole("button", { name: "quoteForm.html" }));
      expect(screen.getByText("Capture input")).toBeInTheDocument();
      expect(screen.getByText("Generating development output…")).toBeInTheDocument();
      expect(codeApi.startCodeGeneration).toHaveBeenCalledTimes(1);
      expect(codeApi.startCodeGeneration).toHaveBeenCalledWith(scope, "d-auto", false);
    });

    it("offers a retry after a recent failure", async () => {
      const user = userEvent.setup();
      unbuilt("d-failed");
      vi.mocked(codeApi.getCodeGeneration).mockResolvedValue({
        job: codeJob("failed", { errorMessage: "AI provider request timed out" }),
      });
      open();

      expect(await screen.findByText("AI provider request timed out")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "quoteForm.js" })).toBeInTheDocument();
      expect(codeApi.startCodeGeneration).not.toHaveBeenCalled();
      await user.click(screen.getByRole("button", { name: "Try again" }));
      expect(codeApi.startCodeGeneration).toHaveBeenCalledWith(scope, "d-failed", false);
    });

    it("browses files and the manifest", async () => {
      const user = userEvent.setup();
      open();
      expect(await screen.findByLabelText("Source of QuoteService.cls")).toHaveValue(artifact.content);
      expect(screen.getByText("Task completed")).toBeInTheDocument();
      expect(screen.getByPlaceholderText("Ask to refine…")).toBeInTheDocument();

      await user.click(await screen.findByRole("button", { name: "package.xml" }));
      expect(screen.getByLabelText("Deployment manifest")).toHaveTextContent("<version>59.0</version>");

      await user.click(screen.getByRole("button", { name: "classes" }));
      expect(screen.queryByRole("button", { name: "Zeta.cls" })).not.toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "Hide file tree" }));
      expect(screen.queryByRole("navigation", { name: "File tree" })).not.toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "Show file tree" }));
      expect(screen.getByRole("button", { name: "Zeta.cls" })).toBeInTheDocument();
    });

    it("validates, then deploys after confirmation", async () => {
      const user = userEvent.setup();
      vi.mocked(deployApi.startDeployment)
        .mockResolvedValueOnce({ deployment: run({}) })
        .mockResolvedValueOnce({ deployment: run({ id: "r2", mode: "deploy", phase: "deploying" }) });
      open();

      await choose(user, "Validate");
      expect(deployApi.startDeployment).toHaveBeenCalledWith(ref, { mode: "validate", ...target });
      expect(await screen.findByText("Ready to deploy")).toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: "Deploy" }));
      expect(deployApi.startDeployment).toHaveBeenCalledTimes(1);
      const dialog = within(screen.getByRole("dialog"));
      expect(dialog.getByText("QuoteService")).toBeInTheDocument();
      await user.click(dialog.getByRole("button", { name: "Validate and Deploy" }));
      expect(deployApi.startDeployment).toHaveBeenLastCalledWith(ref, { mode: "deploy", ...target });
      expect(await screen.findByText("Ada deployed packages to Dev")).toBeInTheDocument();
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("links validation errors to their file", async () => {
      const user = userEvent.setup();
      vi.mocked(deployApi.startDeployment).mockResolvedValue({
        deployment: run({
          mode: "deploy",
          status: "failed",
          problems: [{ component: "Zeta", message: "Unexpected token", artifactId: "a2", line: 1 }],
        }),
      });
      vi.mocked(workspaceApi.sendChatMessage).mockResolvedValue({ workspace });
      open();

      await choose(user, "Deploy");
      await user.click(screen.getByRole("button", { name: "Validate and Deploy" }));
      expect(await screen.findByText("Validation failed. Nothing was deployed.")).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "Zeta · line 1" }));
      expect(await screen.findByLabelText("Source of Zeta.cls")).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "Fix with AI" }));
      expect(workspaceApi.sendChatMessage).toHaveBeenCalledWith(
        ref,
        expect.objectContaining({ section: "code", artifactId: "a2" }),
      );
    });

    it("keeps unsaved edits and blocks deployment until they are saved", async () => {
      const user = userEvent.setup();
      vi.mocked(codeApi.updateGeneratedArtifact).mockResolvedValue({ artifact });
      open();
      await user.type(await screen.findByLabelText("Source of QuoteService.cls"), "x");
      await choose(user, "Validate");
      expect(screen.getByRole("menuitem", { name: "Validate" })).toBeDisabled();
      expect(screen.getByText("Save or discard your edits first.")).toBeInTheDocument();

      await user.click(screen.getByRole("tab", { name: /Data Records/ }));
      await user.click(screen.getByRole("tab", { name: /Development output/ }));
      await user.click(await screen.findByRole("button", { name: "Save" }));
      await waitFor(() =>
        expect(codeApi.updateGeneratedArtifact).toHaveBeenCalledWith(scope, "a1", `${artifact.content}x`),
      );
      await waitFor(() => expect(screen.queryByText("Unsaved changes")).not.toBeInTheDocument());
    });

    it("excludes a component and writes the summary document", async () => {
      const user = userEvent.setup();
      vi.mocked(deployApi.setFileIncluded).mockResolvedValue({ deployment: ready });
      vi.mocked(workspaceApi.generateCodeDocument).mockImplementation(async () => {
        vi.mocked(deployApi.getDeployment).mockResolvedValue({
          deployment: { ...ready, document: { content: "## What was built", generatedAt: "", stale: false } },
        });
        return {
          workspace: { ...workspace, tasks: { code: { id: "t1", kind: "generate", status: "completed", startedAt: "" } } },
        };
      });
      open();
      await screen.findByLabelText("Source of QuoteService.cls");
      await user.click(screen.getByRole("button", { name: "Development output actions" }));
      await user.click(screen.getByRole("menuitem", { name: "Exclude from deployment" }));
      expect(deployApi.setFileIncluded).toHaveBeenCalledWith(ref, "a1", false);

      await user.click(screen.getByRole("button", { name: /Document/ }));
      expect(await screen.findByRole("heading", { name: "What was built" })).toBeInTheDocument();
      expect(workspaceApi.generateCodeDocument).toHaveBeenCalledTimes(1);
    });
  });

  it("reports a missing story", async () => {
    renderWithClient(<UserStoryDetailClient projectId="p1" storyId="missing" />);
    expect(await screen.findByText("User story not found")).toBeInTheDocument();
  });
});
