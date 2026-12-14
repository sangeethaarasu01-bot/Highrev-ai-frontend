import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { ObjectArtifactsExplorerClient } from "./object-artifacts-explorer-client";

export default function ObjectArtifactsExplorerPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <ObjectArtifactsExplorerClient />
    </Suspense>
  );
}