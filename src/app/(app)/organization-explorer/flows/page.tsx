import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { FlowsExplorerClient } from "./flows-explorer-client";

export default function FlowsExplorerPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <FlowsExplorerClient />
    </Suspense>
  );
}