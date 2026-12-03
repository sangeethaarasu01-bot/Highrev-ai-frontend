"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ApiClientError } from "@/lib/api-client";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  useAcceptInvitationMutation,
  useDeclineInvitationMutation,
} from "@/hooks/use-workspaces";

export function WorkspaceInviteAcceptClient() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get("token") ?? "";
  const acceptMutation = useAcceptInvitationMutation();
  const declineMutation = useDeclineInvitationMutation();
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      setNotice("This invitation link is missing a token.");
    }
  }, [token]);

  const error =
    acceptMutation.error instanceof ApiClientError
      ? acceptMutation.error.message
      : declineMutation.error instanceof ApiClientError
        ? declineMutation.error.message
        : null;

  if (!token) {
    return (
      <div className="mx-auto w-full max-w-lg px-4 py-12">
        <Alert variant="destructive">Invalid invitation link.</Alert>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-lg px-4 py-12">
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h1 className="text-xl font-semibold text-zinc-900">Workspace invitation</h1>
        <p className="mt-2 text-sm text-zinc-500">
          Accept to join the workspace with the permissions assigned by your teammate.
        </p>

        {notice ? <Alert className="mt-4">{notice}</Alert> : null}
        {error ? (
          <Alert variant="destructive" className="mt-4">
            {error}
          </Alert>
        ) : null}

        <div className="mt-6 flex flex-wrap gap-3">
          <Button
            type="button"
            className="bg-teal-200/80 text-teal-950 hover:bg-teal-300/90"
            disabled={acceptMutation.isPending}
            onClick={() => {
              setNotice(null);
              acceptMutation.mutate(token, {
                onSuccess: () => {
                  router.replace("/overview");
                },
              });
            }}
          >
            {acceptMutation.isPending ? "Accepting…" : "Accept invitation"}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={declineMutation.isPending}
            onClick={() => {
              declineMutation.mutate(token, {
                onSuccess: () => {
                  setNotice("Invitation declined.");
                  router.replace("/overview");
                },
              });
            }}
          >
            Decline
          </Button>
          <Link
            href="/settings"
            className="inline-flex h-8 items-center text-sm font-medium text-teal-700 underline"
          >
            Workspace settings
          </Link>
        </div>
      </div>
    </div>
  );
}