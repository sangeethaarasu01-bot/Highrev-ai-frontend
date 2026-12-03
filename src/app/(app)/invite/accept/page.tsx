import { Suspense } from "react";
import { WorkspaceInviteAcceptClient } from "@/components/workspace/workspace-invite-accept-client";

export default function InviteAcceptPage() {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-zinc-500">Loading invitation…</p>}>
      <WorkspaceInviteAcceptClient />
    </Suspense>
  );
}