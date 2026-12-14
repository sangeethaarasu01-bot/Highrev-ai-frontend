"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { ApiClientError } from "@/lib/api-client";
import { resendVerificationEmail } from "@/lib/api/auth";
import { fetchWorkspaceInvitationPreview } from "@/lib/api/workspaces";
import { Alert } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "cn";
import { useAuthMe, useLogoutMutation } from "@/hooks/use-auth";
import {
  useAcceptInvitationMutation,
  useDeclineInvitationMutation,
} from "@/hooks/use-workspaces";
import { appendSearchParam } from "@/lib/append-search-param";
import { formatDateTime } from "@/lib/format";

function inviteReturnPath(token: string): string {
  return `/invite/accept?token=${encodeURIComponent(token)}`;
}

export function WorkspaceInviteAcceptClient() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const token = searchParams.get("token") ?? "";
  const returnPath = token ? inviteReturnPath(token) : null;
  const shouldAutoAccept =
    searchParams.get("verified") === "1" || searchParams.get("autoAccept") === "1";
  const autoAcceptAttempted = useRef(false);
  const [declinedNotice, setDeclinedNotice] = useState(false);

  const { data: profile, isLoading: profileLoading, isError: profileIsError } =
    useAuthMe();
  const isLoggedIn = Boolean(profile?.user) && !profileIsError;
  const logoutMutation = useLogoutMutation();
  const acceptMutation = useAcceptInvitationMutation();
  const declineMutation = useDeclineInvitationMutation();

  const previewQuery = useQuery({
    queryKey: ["workspaces", "invitation-preview", token],
    queryFn: () => fetchWorkspaceInvitationPreview(token),
    enabled: token.length >= 16,
    retry: false,
  });

  const resendVerificationMutation = useMutation({
    mutationFn: () =>
      resendVerificationEmail(
        returnPath ? { next: returnPath } : undefined,
      ),
  });

  const preview = previewQuery.data?.preview;
  const sessionEmail = profile?.user.email?.trim().toLowerCase() ?? "";
  const invitedEmail = preview?.invitedEmail?.trim().toLowerCase() ?? "";
  const emailMatches =
    isLoggedIn &&
    Boolean(sessionEmail) &&
    Boolean(invitedEmail) &&
    sessionEmail === invitedEmail;
  const needsVerification =
    emailMatches && profile?.user.emailVerified === false;
  const canCompleteAccept =
    Boolean(preview?.actionable) && emailMatches && !needsVerification;

  const inviteeSetupPath = `/invite/setup?token=${encodeURIComponent(token)}`;

  const beginAccept = () => {
    acceptMutation.mutate(token, {
      onSuccess: () => {
        router.replace("/overview");
      },
    });
  };

  useEffect(() => {
    if (searchParams.get("verified") === "1") {
      void queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
    }
  }, [queryClient, searchParams]);

  useEffect(() => {
    if (!canCompleteAccept || !shouldAutoAccept || autoAcceptAttempted.current) {
      return;
    }
    autoAcceptAttempted.current = true;
    acceptMutation.mutate(token, {
      onSuccess: () => {
        router.replace("/overview");
      },
    });
  }, [acceptMutation, canCompleteAccept, router, shouldAutoAccept, token]);

  useEffect(() => {
    if (!token || previewQuery.isLoading || profileLoading || !preview) {
      return;
    }
    if (!preview.actionable || preview.accountExists) {
      return;
    }
    if (
      searchParams.get("created") === "1" ||
      searchParams.get("verified") === "1"
    ) {
      return;
    }
    if (emailMatches) {
      return;
    }
    router.replace(inviteeSetupPath);
  }, [
    emailMatches,
    inviteeSetupPath,
    preview,
    previewQuery.isLoading,
    profileLoading,
    router,
    searchParams,
    token,
  ]);

  const actionError =
    acceptMutation.error instanceof ApiClientError
      ? acceptMutation.error.message
      : declineMutation.error instanceof ApiClientError
        ? declineMutation.error.message
        : null;

  const devVerifyToken = searchParams.get("devVerifyToken");
  const accountCreated = searchParams.get("created") === "1";

  if (!token) {
    return (
      <div className="mx-auto w-full max-w-lg">
        <Alert variant="destructive">Invalid invitation link.</Alert>
      </div>
    );
  }

  if (previewQuery.isLoading || profileLoading) {
    return (
      <div className="flex flex-col items-center gap-3 py-10">
        <Loader2 className="size-8 animate-spin text-teal-700" aria-hidden />
        <p className="text-sm text-zinc-600">Loading invitation…</p>
      </div>
    );
  }

  if (previewQuery.isError) {
    const message =
      previewQuery.error instanceof ApiClientError
        ? previewQuery.error.message
        : "This invitation link is invalid.";
    return (
      <InviteCard>
        <Alert variant="destructive">{message}</Alert>
      </InviteCard>
    );
  }

  if (!preview) {
    return null;
  }

  const statusMessage = (() => {
    if (declinedNotice || preview.status === "declined") {
      return "You have declined this workspace invitation.";
    }
    if (preview.actionable) {
      return `You've been invited to join ${preview.workspaceName} as ${preview.roleLabel}.`;
    }
    if (preview.status === "expired") {
      return "This invitation has expired. Please request a new invitation.";
    }
    if (preview.status === "accepted") {
      return "Your invitation has been accepted successfully.";
    }
    if (preview.status === "revoked") {
      return "This invitation is no longer available.";
    }
    return "This invitation is no longer available.";
  })();

  const loginHref = returnPath
    ? `/login?next=${encodeURIComponent(returnPath)}`
    : "/login";

  const continueAsInvitee = () => {
    if (!preview.actionable) {
      return;
    }
    if (preview.accountExists) {
      if (isLoggedIn) {
        logoutMutation.mutate({ redirectTo: loginHref });
      } else {
        router.push(loginHref);
      }
      return;
    }
    if (isLoggedIn) {
      logoutMutation.mutate({ redirectTo: inviteeSetupPath });
    } else {
      router.push(inviteeSetupPath);
    }
  };

  const handlePrimaryAccept = () => {
    if (!preview.actionable) {
      return;
    }
    if (canCompleteAccept) {
      beginAccept();
      return;
    }
    continueAsInvitee();
  };

  const wrongSession = isLoggedIn && !emailMatches;

  const primaryActionLabel = (() => {
    if (acceptMutation.isPending) {
      return "Accepting…";
    }
    if (canCompleteAccept) {
      return "Accept invitation";
    }
    if (needsVerification && emailMatches) {
      return "Verify email to accept";
    }
    if (!preview.accountExists) {
      return "Set password to join";
    }
    return "Sign in to accept";
  })();

  return (
    <InviteCard>
      <h1 className="text-xl font-semibold text-zinc-900">Workspace invitation</h1>
      <p className="mt-2 text-sm leading-relaxed text-zinc-600">{statusMessage}</p>

      <InvitationDetails preview={preview} />

      {accountCreated && needsVerification ? (
        <Alert className="mt-4">
          Account created. Verify your email address to finish joining this workspace.
        </Alert>
      ) : null}

      {wrongSession ? (
        <Alert className="mt-4">
          You are signed in as {profile?.user.email}. This invitation is for{" "}
          {preview.invitedEmail}.
          {preview.accountExists
            ? " Sign in with that email to accept."
            : " Use Set password to join to create the invited account—no separate registration page and no personal workspace."}
        </Alert>
      ) : null}

      {needsVerification ? (
        <Alert className="mt-4">
          Please verify your email address to accept this invitation.
        </Alert>
      ) : null}

      {actionError ? (
        <Alert variant="destructive" className="mt-4">
          {actionError}
        </Alert>
      ) : null}

      {devVerifyToken ? (
        <Alert className="mt-4">
          Dev verification link:{" "}
          <Link
            href={appendSearchParam(
              `/verify-email?token=${encodeURIComponent(devVerifyToken)}`,
              "next",
              returnPath ?? "/overview",
            )}
            className="font-medium text-teal-700 underline"
          >
            Verify email and continue
          </Link>
        </Alert>
      ) : null}

      {resendVerificationMutation.isSuccess && resendVerificationMutation.data?.token ? (
        <Alert className="mt-4">
          Verification link (local dev):{" "}
          <Link
            href={appendSearchParam(
              `/verify-email?token=${encodeURIComponent(resendVerificationMutation.data.token)}`,
              "next",
              returnPath ?? "/overview",
            )}
            className="font-medium text-teal-700 underline"
          >
            Verify email and continue
          </Link>
        </Alert>
      ) : null}

      <div className="mt-6 flex flex-wrap gap-3">
        {preview.actionable ? (
          <>
            <Button
              type="button"
              className="bg-teal-200/80 text-teal-950 hover:bg-teal-300/90"
              disabled={
                acceptMutation.isPending ||
                (emailMatches && needsVerification)
              }
              onClick={handlePrimaryAccept}
            >
              {primaryActionLabel}
            </Button>

            {isLoggedIn && emailMatches && needsVerification ? (
              <Button
                type="button"
                variant="outline"
                disabled={resendVerificationMutation.isPending}
                onClick={() => resendVerificationMutation.mutate()}
              >
                {resendVerificationMutation.isPending
                  ? "Sending…"
                  : "Send verification email"}
              </Button>
            ) : null}

            {isLoggedIn && emailMatches && !needsVerification ? (
              <Button
                type="button"
                variant="outline"
                disabled={declineMutation.isPending}
                onClick={() => {
                  declineMutation.mutate(token, {
                    onSuccess: async () => {
                      setDeclinedNotice(true);
                      await queryClient.invalidateQueries({
                        queryKey: ["workspaces", "invitation-preview", token],
                      });
                    },
                  });
                }}
              >
                {declineMutation.isPending ? "Declining…" : "Decline"}
              </Button>
            ) : null}

            {!isLoggedIn ? (
              <Link href={loginHref} className={cn(buttonVariants({ variant: "outline" }))}>
                Sign in
              </Link>
            ) : null}

            {wrongSession ? (
              <Button
                type="button"
                variant="outline"
                disabled={logoutMutation.isPending}
                onClick={continueAsInvitee}
              >
                {logoutMutation.isPending
                  ? "Signing out…"
                  : preview.accountExists
                    ? "Switch account"
                    : "Continue as invited user"}
              </Button>
            ) : null}
          </>
        ) : null}

        {preview.status === "accepted" ? (
          <>
            <Link href="/overview" className={cn(buttonVariants({ variant: "default" }))}>
              Go to dashboard
            </Link>
            {isLoggedIn ? (
              <Link href="/settings" className={cn(buttonVariants({ variant: "outline" }))}>
                Workspace settings
              </Link>
            ) : null}
          </>
        ) : null}
      </div>
    </InviteCard>
  );
}

function InvitationDetails({
  preview,
}: {
  preview: NonNullable<
    Awaited<ReturnType<typeof fetchWorkspaceInvitationPreview>>["preview"]
  >;
}) {
  return (
    <dl className="mt-4 space-y-2 rounded-xl border border-zinc-200 bg-zinc-50/80 px-4 py-3 text-sm">
      <DetailRow label="Workspace" value={preview.workspaceName} />
      <DetailRow label="Invited by" value={preview.inviterName} />
      <DetailRow label="Role" value={preview.roleLabel} />
      <DetailRow label="Sent to" value={preview.invitedEmail} />
      <DetailRow label="Expires" value={formatDateTime(preview.expiresAt)} />
    </dl>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-zinc-500">{label}</dt>
      <dd className="font-medium text-zinc-900">{value}</dd>
    </div>
  );
}

function InviteCard({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
      {children}
    </div>
  );
}