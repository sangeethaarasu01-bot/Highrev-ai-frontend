"use client";

import type { PublicRelationshipMetadata, RelationshipType } from "@/lib/api/types";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { PaginationControls } from "@/components/explorer/pagination-controls";

type RelationshipsTableProps = {
  relationships: PublicRelationshipMetadata[];
  page: number;
  totalPages: number;
  total: number;
  onPageChange: (page: number) => void;
  relationshipType: RelationshipType | "all";
  onRelationshipTypeChange: (type: RelationshipType | "all") => void;
  isLoading?: boolean;
  errorMessage?: string | null;
};

const TYPE_LABELS: Record<RelationshipType, string> = {
  lookup: "Lookup",
  master_detail: "Master-Detail",
  child_relationship: "Child relationship",
};

export function RelationshipsTable({
  relationships,
  page,
  totalPages,
  total,
  onPageChange,
  relationshipType,
  onRelationshipTypeChange,
  isLoading,
  errorMessage,
}: RelationshipsTableProps) {
  if (isLoading) {
    return <Skeleton className="h-64 w-full" />;
  }

  if (errorMessage) {
    return <p className="text-sm text-destructive">{errorMessage}</p>;
  }

  return (
    <div className="space-y-3">
      <select
        className="h-9 rounded-lg border border-input bg-background px-2 text-sm"
        value={relationshipType}
        onChange={(event) =>
          onRelationshipTypeChange(event.target.value as RelationshipType | "all")
        }
        aria-label="Relationship type filter"
      >
        <option value="all">All relationship types</option>
        <option value="lookup">Lookup</option>
        <option value="master_detail">Master-Detail</option>
        <option value="child_relationship">Child relationship</option>
      </select>

      {relationships.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No relationships found for this object in the selected snapshot.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-xs text-muted-foreground">
                <th className="px-3 py-2 font-medium">Type</th>
                <th className="px-3 py-2 font-medium">Relationship name</th>
                <th className="px-3 py-2 font-medium">Field</th>
                <th className="px-3 py-2 font-medium">Parent / target</th>
                <th className="px-3 py-2 font-medium">Child</th>
                <th className="px-3 py-2 font-medium">Child field</th>
              </tr>
            </thead>
            <tbody>
              {relationships.map((relationship) => (
                <tr key={relationship.id} className="border-b border-border/80">
                  <td className="px-3 py-2">
                    <Badge variant="outline">
                      {TYPE_LABELS[relationship.relationshipType]}
                    </Badge>
                  </td>
                  <td className="px-3 py-2">{relationship.relationshipName ?? "—"}</td>
                  <td className="px-3 py-2 font-mono text-xs">
                    {relationship.sourceField ?? "—"}
                  </td>
                  <td className="px-3 py-2 font-mono text-xs">
                    {relationship.targetObject ?? relationship.referenceTargets?.join(", ") ?? "—"}
                  </td>
                  <td className="px-3 py-2 font-mono text-xs">
                    {relationship.childObject ?? "—"}
                  </td>
                  <td className="px-3 py-2 font-mono text-xs">
                    {relationship.childField ?? "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <PaginationControls
        page={page}
        totalPages={totalPages}
        total={total}
        onPageChange={onPageChange}
      />
    </div>
  );
}