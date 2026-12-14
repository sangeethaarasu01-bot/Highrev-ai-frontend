import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { LwcExplorerClient } from "./lwc-explorer-client";

export default function LwcExplorerPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <LwcExplorerClient />
    </Suspense>
  );
}