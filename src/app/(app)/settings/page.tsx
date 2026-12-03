import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { WorkspaceSettingsClient } from "@/components/settings/workspace-settings-client";

export default function SettingsPage() {
  return (
    <Suspense fallback={<SettingsPageFallback />}>
      <WorkspaceSettingsClient />
    </Suspense>
  );
}

function SettingsPageFallback() {
  return (
    <div className="xl">
      <Skeleton className="h-9 w-56" />
      <Skeleton className="mt-6 h-11 w-80" />
      <Skeleton className="mt-6 h-64 w-full" />
    </div>
  );
}
