import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { ObjectsExplorerClient } from "./objects-explorer-client";

export default function ObjectsExplorerPage() {
  return (
    <Suspense fallback={<ObjectsExplorerFallback />}>
      <ObjectsExplorerClient />
    </Suspense>
  );
}

function ObjectsExplorerFallback() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-10 w-1/2" />
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-96 w-full" />
    </div>
  );
}