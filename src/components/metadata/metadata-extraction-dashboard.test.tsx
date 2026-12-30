import type { ReactNode } from "react";
import { screen } from "@testing-library/dom";
import { cleanup, render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MetadataExtractionDashboard } from "@/components/metadata/metadata-extraction-dashboard";
import type { PublicExtractionJob } from "@/lib/api/types";
import * as metadataApi from "@/lib/api/metadata";

vi.mock("@/hooks/use-workspace-context", () => ({
  useWorkspaceContext: () => ({
    authLoading: false,
    workspaceId: "ws-1",
    salesforceConnectionId: "sf-1",
    profile: { workspaces: [{ workspaceId: "ws-1" }] },
    activeConnection: null,
    connectionsLoading: false,
  }),
}));

vi.mock("@/lib/api/metadata", () => ({
  fetchMetadataJobs: vi.fn(),
  fetchMetadataSnapshots: vi.fn(),
}));

vi.mock("@/components/dashboard/extraction-actions", () => ({
  ExtractionActions: () => <div>Run metadata extraction</div>,
}));

function renderWithClient(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

function makeJob(id: string): PublicExtractionJob {
  return {
    id,
    workspaceId: "ws-1",
    salesforceConnectionId: "sf-1",
    createdBy: "u1",
    status: "completed",
    progressPercent: 100,
    objectCount: 4,
    fieldCount: 12,
    relationshipCount: 0,
    validationRuleCount: 0,
    recordTypeCount: 0,
    pageLayoutCount: 0,
    jobType: "object_metadata",
    apexClassCount: 0,
    apexTriggerCount: 0,
    flowCount: 0,
    flowVersionCount: 0,
    flowElementCount: 0,
    flowConnectionCount: 0,
    profileCount: 0,
    permissionSetCount: 0,
    permissionSetGroupCount: 0,
    grantedObjectPermissionCount: 0,
    grantedFieldPermissionCount: 0,
    systemPermissionCount: 0,
    componentAccessCount: 0,
    lwcBundleCount: 0,
    lwcResourceCount: 0,
    failedComponentCount: 0,
    retryCount: 0,
    maxRetries: 3,
    partialFailure: false,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
}

describe("MetadataExtractionDashboard", () => {
  beforeEach(() => {
    cleanup();
    vi.mocked(metadataApi.fetchMetadataJobs).mockReset();
    vi.mocked(metadataApi.fetchMetadataSnapshots).mockReset();
    vi.mocked(metadataApi.fetchMetadataSnapshots).mockResolvedValue({
      snapshots: [],
      pagination: { page: 1, limit: 50, total: 0, totalPages: 0 },
    });
  });

  it("loads extraction history in pages and fetches the next page", async () => {
    const user = userEvent.setup();
    vi.mocked(metadataApi.fetchMetadataJobs).mockImplementation(
      async (_workspaceId, options) => {
        const page = options?.page ?? 1;
        const limit = options?.limit ?? 20;
        if (limit === 10) {
          return {
            jobs: [makeJob(`history-${page}`)],
            pagination: { page, limit: 10, total: 12, totalPages: 2 },
          };
        }
        return {
          jobs: [makeJob("dashboard-1")],
          pagination: { page: 1, limit: 50, total: 12, totalPages: 1 },
        };
      },
    );

    renderWithClient(<MetadataExtractionDashboard />);

    expect(await screen.findByText("Page 1 of 2 · 12 total")).toBeInTheDocument();
    expect(
      vi.mocked(metadataApi.fetchMetadataJobs).mock.calls.some(
        ([, options]) => options?.page === 1 && options?.limit === 10,
      ),
    ).toBe(true);

    await user.click(screen.getByRole("button", { name: /next/i }));
    expect(await screen.findByText("Page 2 of 2 · 12 total")).toBeInTheDocument();
    expect(
      vi.mocked(metadataApi.fetchMetadataJobs).mock.calls.some(
        ([, options]) => options?.page === 2 && options?.limit === 10,
      ),
    ).toBe(true);
  });
});
