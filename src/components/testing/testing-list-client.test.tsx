import type { ReactNode } from "react";
import { screen } from "@testing-library/dom";
import { cleanup, render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TestingListClient } from "@/components/testing/testing-list-client";
import type { PublicTestSuite } from "@/lib/api/types";
import * as testSuitesApi from "@/lib/api/test-suites";

const routerPush = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: routerPush }),
}));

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

vi.mock("@/lib/api/test-suites", () => ({
  listTestSuites: vi.fn(),
  createTestSuite: vi.fn(),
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

const sampleSuite: PublicTestSuite = {
  id: "s1",
  workspaceId: "ws-1",
  name: "Customer facing chatbot testing",
  prompt: "Cover chatbot greeting, fallback, and handoff flows.",
  documents: [],
  documentCount: 0,
  testCaseCount: 0,
  lastRunAt: null,
  lastRunResult: null,
  lastRunResultLabel: null,
  createdBy: { id: "u1", fullName: "Stacy" },
  updatedBy: { id: "u1", fullName: "Stacy" },
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("TestingListClient", () => {
  beforeEach(() => {
    cleanup();
    routerPush.mockReset();
    vi.mocked(testSuitesApi.listTestSuites).mockReset();
    vi.mocked(testSuitesApi.createTestSuite).mockReset();
  });

  it("shows a loading state", () => {
    vi.mocked(testSuitesApi.listTestSuites).mockImplementation(
      () => new Promise(() => undefined),
    );
    renderWithClient(<TestingListClient />);
    expect(screen.getByText(/loading test suites/i)).toBeInTheDocument();
  });

  it("shows an empty state", async () => {
    vi.mocked(testSuitesApi.listTestSuites).mockResolvedValue({
      testSuites: [],
      pagination: { page: 1, limit: 10, total: 0, totalPages: 0 },
    });
    renderWithClient(<TestingListClient />);
    expect(await screen.findByText(/no test suites yet/i)).toBeInTheDocument();
  });

  it("renders the testing list from the screenshot", async () => {
    vi.mocked(testSuitesApi.listTestSuites).mockResolvedValue({
      testSuites: [sampleSuite],
      pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
    });
    renderWithClient(<TestingListClient />);
    expect(
      await screen.findByText("Customer facing chatbot testing"),
    ).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Test suite" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Test Cases" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Last Run" })).toBeInTheDocument();
    expect(
      screen.getByRole("columnheader", { name: "Result of last run" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Created by" })).toBeInTheDocument();
    expect(screen.getByText("0")).toBeInTheDocument();
    expect(screen.getAllByText("—")).toHaveLength(2);
    expect(screen.getByText("Stacy")).toBeInTheDocument();
    expect(screen.getByText("1-1 of 1 items")).toBeInTheDocument();
    expect(screen.getByText("1 of 1 pages")).toBeInTheDocument();
  });

  it("opens the create test suite page", async () => {
    const user = userEvent.setup();
    vi.mocked(testSuitesApi.listTestSuites).mockResolvedValue({
      testSuites: [],
      pagination: { page: 1, limit: 10, total: 0, totalPages: 0 },
    });
    renderWithClient(<TestingListClient />);
    await screen.findByText(/no test suites yet/i);
    await user.click(screen.getAllByRole("button", { name: /create test suite/i })[0]!);
    expect(routerPush).toHaveBeenCalledWith("/testing/new");
  });
});
