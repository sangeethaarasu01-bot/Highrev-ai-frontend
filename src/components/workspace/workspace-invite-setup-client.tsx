"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { ApiClientError } from "@/lib/api-client";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  fetchWorkspaceInvitationPreview,
  registerFromInvitation,
} from "@/lib/api/workspaces";
import { useAppContextStore } from "@/stores/app-context-store";

const setupSchema = z
  .object({
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string().min(8, "Confirm your password"),
  })
  .refine((value) => value.password === value.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type SetupForm = z.infer<typeof setupSchema>;

export function WorkspaceInviteSetupClient() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const setWorkspaceId = useAppContextStore((state) => state.setWorkspaceId);
  const token = searchParams.get("token") ?? "";
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const previewQuery = useQuery({
    queryKey: ["workspaces", "invitation-preview", token],
    queryFn: () => fetchWorkspaceInvitationPreview(token),
    enabled: token.length >= 16,
    retry: false,
  });

  const form = useForm<SetupForm>({
    resolver: zodResolver(setupSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  const registerMutation = useMutation({
    mutationFn: (values: SetupForm) =>
      registerFromInvitation({
        token,
        password: values.password,
        confirmPassword: values.confirmPassword,
      }),
    onSuccess: async (data) => {
      await queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
      setWorkspaceId(data.workspaceId);
      router.replace("/overview");
    },
  });

  if (!token) {
    return <Alert variant="destructive">Missing invitation token.</Alert>;
  }

  if (previewQuery.isLoading) {
    return (
      <div className="flex flex-col items-center gap-3 py-10">
        <Loader2 className="size-8 animate-spin text-teal-700" aria-hidden />
        <p className="text-sm text-zinc-600">Loading invitation…</p>
      </div>
    );
  }

  if (previewQuery.isError || !previewQuery.data?.preview.actionable) {
    const message =
      previewQuery.error instanceof ApiClientError
        ? previewQuery.error.message
        : "This invitation can no longer be used for signup.";
    return <Alert variant="destructive">{message}</Alert>;
  }

  const preview = previewQuery.data.preview;

  if (preview.accountExists) {
    return (
      <div className="space-y-4">
        <Alert>
          An account already exists for {preview.invitedEmail}. Sign in to accept this
          invitation.
        </Alert>
        <Link
          href={`/login?next=${encodeURIComponent(`/invite/accept?token=${encodeURIComponent(token)}`)}`}
          className="inline-flex h-10 items-center rounded-lg bg-teal-600 px-4 text-sm font-medium text-white hover:bg-teal-700"
        >
          Sign in
        </Link>
      </div>
    );
  }

  const errorMessage =
    registerMutation.error instanceof ApiClientError
      ? registerMutation.error.message
      : registerMutation.error
        ? "Unable to create account"
        : null;

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
          Set your password
        </h1>
        <p className="text-sm text-zinc-500">
          Create your TekziIQ account to join {preview.workspaceName} as{" "}
          {preview.roleLabel}.
        </p>
      </div>

      {errorMessage ? <Alert variant="destructive">{errorMessage}</Alert> : null}

      <form
        className="space-y-4"
        noValidate
        onSubmit={form.handleSubmit((values) => registerMutation.mutate(values))}
      >
        <div className="space-y-2">
          <Label htmlFor="invite-email">Work email</Label>
          <Input
            id="invite-email"
            type="email"
            readOnly
            value={preview.invitedEmail}
            className="h-11 border-zinc-200 bg-zinc-50"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="invite-password">Password</Label>
          <div className="relative">
            <Input
              id="invite-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              className="h-11 border-zinc-200 pr-10"
              {...form.register("password")}
            />
            <button
              type="button"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-500"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          {form.formState.errors.password?.message ? (
            <p className="text-sm text-destructive">
              {form.formState.errors.password.message}
            </p>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="invite-confirm-password">Confirm password</Label>
          <div className="relative">
            <Input
              id="invite-confirm-password"
              type={showConfirm ? "text" : "password"}
              autoComplete="new-password"
              className="h-11 border-zinc-200 pr-10"
              {...form.register("confirmPassword")}
            />
            <button
              type="button"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-500"
              onClick={() => setShowConfirm((value) => !value)}
              aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
            >
              {showConfirm ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          {form.formState.errors.confirmPassword?.message ? (
            <p className="text-sm text-destructive">
              {form.formState.errors.confirmPassword.message}
            </p>
          ) : null}
        </div>

        <Button
          type="submit"
          className="h-11 w-full bg-teal-600 text-white hover:bg-teal-700"
          disabled={registerMutation.isPending}
        >
          {registerMutation.isPending ? "Creating account…" : "Set password and continue"}
        </Button>
      </form>

      <p className="text-sm text-zinc-500">
        Already have an account?{" "}
        <Link
          href={`/login?next=${encodeURIComponent(`/invite/accept?token=${encodeURIComponent(token)}`)}`}
          className="font-medium text-teal-700 underline"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}