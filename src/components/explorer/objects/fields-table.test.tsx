import { screen } from "@testing-library/dom";
import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { PublicFieldMetadata } from "@/lib/api/types";
import { FieldsTable } from "@/components/explorer/objects/fields-table";

const field: PublicFieldMetadata = {
  id: "f1",
  workspaceId: "w1",
  salesforceConnectionId: "c1",
  extractionJobId: "j1",
  snapshotId: "s1",
  objectApiName: "Account",
  apiName: "Name",
  label: "Account Name",
  dataType: "string",
  required: true,
  nullable: false,
  unique: false,
  externalId: false,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("FieldsTable", () => {
  it("renders fields and opens details callback", async () => {
    const user = userEvent.setup();
    const onSelectField = vi.fn();

    render(
      <FieldsTable
        fields={[field]}
        page={1}
        totalPages={1}
        total={1}
        onPageChange={() => undefined}
        onSelectField={onSelectField}
      />,
    );

    expect(screen.getByText("Account Name")).toBeInTheDocument();
    await user.click(screen.getByText("Account Name"));
    expect(onSelectField).toHaveBeenCalledWith(field);
  });
});