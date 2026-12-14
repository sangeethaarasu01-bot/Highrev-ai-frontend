import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { ApexExplorerClient } from "./apex-explorer-client";

export default function ApexExplorerPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <ApexExplorerClient />
    </Suspense>
  );
}