"use client";

import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ApiClientError } from "@/lib/api-client";
import {
  changeEmail,
  changePassword,
  logoutAllDevices,
  resendVerificationEmail,
  updateProfile,
} from "@/lib/api/auth";
import { useAuthMe } from "@/hooks/use-auth";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function AccountSettingsClient() {
  const queryClient = useQueryClient();
  const { data: profile, isLoading } = useAuthMe();
  const user = profile?.user;
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setFullName(user.fullName);
      setEmail(user.email);
    }
  }, [user]);

  const profileMutation = useMutation({
    mutationFn: () => updateProfile({ fullName: fullName.trim() }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
      setNotice("Profile updated.");
    },
  });

  const emailMutation = useMutation({
    mutationFn: () => changeEmail(email.trim()),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
      setNotice("Verification sent to your new email address.");
    },
  });

  const passwordMutation = useMutation({
    mutationFn: () =>
      changePassword({
        currentPassword,
        newPassword,
      }),
    onSuccess: () => {
      setCurrentPassword("");
      setNewPassword("");
      setNotice("Password updated on this device. Other sessions were signed out.");
    },
  });

  const resendMutation = useMutation({
    mutationFn: () => resendVerificationEmail(),
    onSuccess: (result) => {
      if (result.token) {
        setNotice(
          `Verification link: ${window.location.origin}/verify-email?token=${encodeURIComponent(result.token)}`,
        );
      } else {
        setNotice("Verification email sent.");
      }
    },
  });

  const logoutAllMutation = useMutation({
    mutationFn: () => logoutAllDevices(),
    onSuccess: () => setNotice("Signed out of other devices."),
  });

  if (isLoading || !user) {
    return <p className="p-6 text-sm text-zinc-500">Loading account…</p>;
  }

  return (
    <div className="mx-auto max-w-xl space-y-6 p-6">
      <h1 className="text-2xl font-semibold text-zinc-900">Account settings</h1>

      {!user.emailVerified ? (
        <Alert>
          Verify your email to create workspaces and accept invitations.{" "}
          <Button
            type="button"
            variant="link"
            className="h-auto p-0"
            disabled={resendMutation.isPending}
            onClick={() => {
              setError(null);
              resendMutation.mutate(undefined, {
                onError: (e) =>
                  setError(
                    e instanceof ApiClientError ? e.message : "Unable to resend",
                  ),
              });
            }}
          >
            Resend verification
          </Button>
        </Alert>
      ) : null}

      {notice ? <Alert>{notice}</Alert> : null}
      {error ? <Alert variant="destructive">{error}</Alert> : null}

      <section className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-6">
        <h2 className="font-medium text-zinc-900">Profile</h2>
        <Label htmlFor="fullName">Full name</Label>
        <Input
          id="fullName"
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
        />
        <Button
          type="button"
          disabled={profileMutation.isPending}
          onClick={() => {
            setError(null);
            profileMutation.mutate(undefined, {
              onError: (e) =>
                setError(e instanceof ApiClientError ? e.message : "Update failed"),
            });
          }}
        >
          Save name
        </Button>
      </section>

      <section className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-6">
        <h2 className="font-medium text-zinc-900">Email</h2>
        <Label htmlFor="email">Work email</Label>
        <Input
          id="email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        {user.pendingEmail ? (
          <p className="text-xs text-zinc-500">
            Pending verification for {user.pendingEmail}
          </p>
        ) : null}
        <Button
          type="button"
          disabled={emailMutation.isPending}
          onClick={() => {
            setError(null);
            emailMutation.mutate(undefined, {
              onError: (e) =>
                setError(e instanceof ApiClientError ? e.message : "Email change failed"),
            });
          }}
        >
          Update email
        </Button>
      </section>

      {user.canChangePassword ? (
        <section className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-6">
          <h2 className="font-medium text-zinc-900">Password</h2>
          <Label htmlFor="currentPassword">Current password</Label>
          <Input
            id="currentPassword"
            type="password"
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
          />
          <Label htmlFor="newPassword">New password</Label>
          <Input
            id="newPassword"
            type="password"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
          />
          <Button
            type="button"
            disabled={passwordMutation.isPending}
            onClick={() => {
              setError(null);
              passwordMutation.mutate(undefined, {
                onError: (e) =>
                  setError(
                    e instanceof ApiClientError ? e.message : "Password change failed",
                  ),
              });
            }}
          >
            Change password
          </Button>
        </section>
      ) : null}

      <section className="rounded-2xl border border-zinc-200 bg-white p-6">
        <Button
          type="button"
          variant="outline"
          disabled={logoutAllMutation.isPending}
          onClick={() => logoutAllMutation.mutate()}
        >
          Sign out other devices
        </Button>
      </section>
    </div>
  );
}