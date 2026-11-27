import { screen } from "@testing-library/dom";
import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { PublicObjectMetadata } from "@/lib/api/types";
import { ObjectList } from "@/components/explorer/objects/object-list";

const object: PublicObjectMetadata = {
  id: "obj-1",
  workspaceId: "w1",
  salesforceConnectionId: "c1",
  extractionJobId: "j1",
  snapshotId: "s1",
  apiName: "Account",
  label: "Account",
  pluralLabel: "Accounts",
  custom: false,
  queryable: true,
  searchable: true,
  createable: true,
  updateable: true,
  deletable: true,
  retrieveable: true,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("ObjectList", () => {
  it("renders objects and handles selection", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();

    render(
      <ObjectList
        objects={[object]}
        selectedObjectId={null}
        onSelect={onSelect}
      />,
    );

    expect(screen.getAllByText("Account").length).toBeGreaterThan(0);
    expect(screen.getByText("Standard")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /queryable/i }));
    expect(onSelect).toHaveBeenCalledWith("obj-1");
  });

  it("shows loading skeleton", () => {
    const { container } = render(
      <ObjectList
        objects={[]}
        selectedObjectId={null}
        onSelect={() => undefined}
        isLoading
      />,
    );

    expect(container.querySelector(".animate-pulse")).toBeTruthy();
  });

  it("shows error and empty states", () => {
    const { rerender } = render(
      <ObjectList
        objects={[]}
        selectedObjectId={null}
        onSelect={() => undefined}
        errorMessage="Failed"
      />,
    );
    expect(screen.getByText("Failed")).toBeInTheDocument();

    rerender(
      <ObjectList
        objects={[]}
        selectedObjectId={null}
        onSelect={() => undefined}
      />,
    );
    expect(screen.getByText(/No objects match/)).toBeInTheDocument();
  });
});