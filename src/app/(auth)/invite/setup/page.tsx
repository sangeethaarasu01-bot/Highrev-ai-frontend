import { Suspense } from "react";
import { WorkspaceInviteSetupClient } from "@/components/workspace/workspace-invite-setup-client";

export default function InviteSetupPage() {
  return (
    <Suspense fallback={<p className="text-sm text-zinc-500">Loading…</p>}>
      <WorkspaceInviteSetupClient />
    </Suspense>
  );
}