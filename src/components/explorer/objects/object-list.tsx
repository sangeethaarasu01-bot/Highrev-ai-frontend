"use client";

import { cn } from "cn";
import type { PublicObjectMetadata } from "@/lib/api/types";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

type ObjectListProps = {
  objects: PublicObjectMetadata[];
  selectedObjectId: string | null;
  onSelect: (objectId: string) => void;
  isLoading?: boolean;
  errorMessage?: string | null;
};

export function ObjectList({
  objects,
  selectedObjectId,
  onSelect,
  isLoading,
  errorMessage,
}: ObjectListProps) {
  if (isLoading) {
    return (
      <SkeletonList />
    );
  }

  if (errorMessage) {
    return (
      <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
        {errorMessage}
      </p>
    );
  }

  if (objects.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No objects match the current filters. Run an object metadata extraction or adjust search.
      </p>
    );
  }

  return (
    <ul className="space-y-1">
      {objects.map((object) => (
        <li key={object.id}>
          <button
            type="button"
            onClick={() => onSelect(object.id)}
            className={cn(
              "w-full rounded-lg border px-3 py-2 text-left transition-colors",
              selectedObjectId === object.id
                ? "border-primary bg-primary/5"
                : "border-border hover:bg-muted/50",
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{object.label}</p>
                <p className="truncate font-mono text-xs text-muted-foreground">
                  {object.apiName}
                </p>
              </div>
              <Badge variant={object.custom ? "secondary" : "outline"}>
                {object.custom ? "Custom" : "Standard"}
              </Badge>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {object.queryable ? "Queryable" : "Not queryable"}
              {object.searchable ? " · Searchable" : ""}
            </p>
          </button>
        </li>
      ))}
    </ul>
  );
}

function SkeletonList() {
  return (
    <div className="space-y-2">
      {Array.from({ length: 6 }).map((_, index) => (
        <Skeleton key={index} className="h-16 w-full" />
      ))}
    </div>
  );
}