import { screen } from "@testing-library/dom";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { PublicRelationshipMetadata } from "@/lib/api/types";
import { RelationshipsTable } from "@/components/explorer/objects/relationships-table";

const relationship: PublicRelationshipMetadata = {
  id: "rel-1",
  workspaceId: "w1",
  salesforceConnectionId: "c1",
  extractionJobId: "j1",
  snapshotId: "s1",
  sourceObject: "Account",
  sourceField: "OwnerId",
  targetObject: "User",
  relationshipType: "lookup",
  relationshipName: "Owner",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("RelationshipsTable", () => {
  it("renders relationship rows", () => {
    render(
      <RelationshipsTable
        relationships={[relationship]}
        page={1}
        totalPages={1}
        total={1}
        onPageChange={() => undefined}
        relationshipType="all"
        onRelationshipTypeChange={() => undefined}
      />,
    );

    expect(screen.getByRole("cell", { name: "Owner" })).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "OwnerId" })).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "User" })).toBeInTheDocument();
  });
});