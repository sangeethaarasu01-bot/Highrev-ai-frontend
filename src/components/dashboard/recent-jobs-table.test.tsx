import { screen } from "@testing-library/dom";
import { cleanup, render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RecentJobsTable } from "@/components/dashboard/recent-jobs-table";
import type { PublicExtractionJob } from "@/lib/api/types";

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

describe("RecentJobsTable", () => {
  beforeEach(() => {
    cleanup();
  });

  it("pages extraction history with previous and next controls", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();

    render(
      <RecentJobsTable
        jobs={[makeJob("job-1")]}
        embedded
        title="Extraction history"
        page={2}
        totalPages={3}
        total={25}
        onPageChange={onPageChange}
      />,
    );

    expect(screen.getByText("Page 2 of 3 · 25 total")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /next/i }));
    expect(onPageChange).toHaveBeenCalledWith(3);
    await user.click(screen.getByRole("button", { name: /previous/i }));
    expect(onPageChange).toHaveBeenCalledWith(1);
  });

  it("hides pagination when there are no jobs", () => {
    render(
      <RecentJobsTable
        jobs={[]}
        embedded
        title="Extraction history"
        page={1}
        totalPages={0}
        total={0}
        onPageChange={() => undefined}
      />,
    );

    expect(screen.getByText(/no extraction jobs yet/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /next/i })).not.toBeInTheDocument();
  });
});
