"use client";

import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { ApiClientError } from "@/lib/api-client";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { WorkspaceSetupClient } from "@/components/workspace/workspace-setup-client";
import { useAuthMe } from "@/hooks/use-auth";
import {
  useAcceptPendingInvitationMutation,
  useMyPendingInvitations,
} from "@/hooks/use-workspaces";
import { resendVerificationEmail } from "@/lib/api/auth";
import { useMutation } from "@tanstack/react-query";

/**
 * Standalone users with no workspace see workspace creation.
 * Invited users with pending invitations must join the inviter's workspace instead.
 */
export function WorkspaceOnboardingGate() {
  const router = useRouter();
  const { data: profile } = useAuthMe();
  const pendingQuery = useMyPendingInvitations();
  const acceptPending = useAcceptPendingInvitationMutation();

  const resendVerification = useMutation({
    mutationFn: () => resendVerificationEmail(),
  });

  if (pendingQuery.isLoading) {
    return (
      <div className="flex flex-col items-center gap-3 py-12">
        <Loader2 className="size-8 animate-spin text-teal-700" aria-hidden />
        <p className="text-sm text-zinc-600">Checking workspace access…</p>
      </div>
    );
  }

  const pending = pendingQuery.data?.invitations ?? [];

  if (pending.length > 0) {
    const invite = pending[0]!;
    const needsVerification = profile?.user.emailVerified === false;

    return (
      <div className="mx-auto w-full max-w-lg space-y-4 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-zinc-900">Join your team workspace</h2>
        <p className="text-sm text-zinc-600">
          You were invited to <strong>{invite.workspaceName}</strong> as{" "}
          <strong>{invite.roleLabel}</strong>. You do not need to create a separate
          personal workspace — accept the invitation to join your admin&apos;s workspace.
        </p>

        {needsVerification ? (
          <Alert>
            Verify your email address first, then join the workspace.
          </Alert>
        ) : null}

        {acceptPending.error instanceof ApiClientError ? (
          <Alert variant="destructive">{acceptPending.error.message}</Alert>
        ) : null}

        {resendVerification.isSuccess && resendVerification.data?.token ? (
          <Alert>
            Dev verification link:{" "}
            <a
              href={`/verify-email?token=${encodeURIComponent(resendVerification.data.token)}`}
              className="font-medium text-teal-700 underline"
            >
              Verify email
            </a>
          </Alert>
        ) : null}

        <div className="flex flex-wrap gap-3">
          {needsVerification ? (
            <Button
              type="button"
              className="bg-teal-600 text-white hover:bg-teal-700"
              disabled={resendVerification.isPending}
              onClick={() => resendVerification.mutate()}
            >
              {resendVerification.isPending ? "Sending…" : "Send verification email"}
            </Button>
          ) : (
            <Button
              type="button"
              className="bg-teal-600 text-white hover:bg-teal-700"
              disabled={acceptPending.isPending}
              onClick={() => {
                acceptPending.mutate(invite.invitationId, {
                  onSuccess: () => {
                    router.replace("/overview");
                  },
                });
              }}
            >
              {acceptPending.isPending ? "Joining…" : `Join ${invite.workspaceName}`}
            </Button>
          )}
        </div>

        <p className="text-xs text-zinc-500">
          You can also open the invitation link from your email to continue signup.
        </p>
      </div>
    );
  }

  return <WorkspaceSetupClient />;
}