import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { SalesforceOrganizationsClient } from "./salesforce-organizations-client";

export default function SalesforceOrganizationsPage() {
  return (
    <Suspense fallback={<SalesforcePageFallback />}>
      <SalesforceOrganizationsClient />
    </Suspense>
  );
}

function SalesforcePageFallback() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4">
      <Skeleton className="h-10 w-1/2" />
      <Skeleton className="h-32 w-full" />
      <Skeleton className="h-48 w-full" />
    </div>
  );
}