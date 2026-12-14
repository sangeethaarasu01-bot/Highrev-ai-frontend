import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { SecurityExplorerClient } from "./security-explorer-client";

export default function SecurityExplorerPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <SecurityExplorerClient />
    </Suspense>
  );
}