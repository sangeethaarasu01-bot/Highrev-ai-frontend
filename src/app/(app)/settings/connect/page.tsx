import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { SalesforceConnectClient } from "@/components/settings/salesforce-connect-client";

export default function SettingsConnectPage() {
  return (
    <Suspense fallback={<ConnectPageFallback />}>
      <SalesforceConnectClient />
    </Suspense>
  );
}

function ConnectPageFallback() {
  return (
    <div className="mx-auto w-full max-w-xl px-4 pt-8">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="mx-auto mt-12 h-32 w-48" />
      <Skeleton className="mx-auto mt-8 h-11 w-full max-w-sm" />
    </div>
  );
}