"use client";

import Link from "next/link";
import { useState } from "react";
import { z } from "zod";
import { ApiClientError } from "@/lib/api-client";
import { forgotPassword } from "@/lib/api/auth";
import { HighRevLogo } from "@/components/auth/highrev-logo";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const schema = z.object({
  email: z.string().email("Enter a valid email"),
});

export function ForgotPasswordClient() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = schema.safeParse({ email });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Invalid email");
      return;
    }
    setError(null);
    setNotice(null);
    setPending(true);
    try {
      await forgotPassword(parsed.data.email.trim());
      setNotice(
        "If an account exists for that email, you will receive password reset instructions.",
      );
    } catch (submitError) {
      setError(
        submitError instanceof ApiClientError
          ? submitError.message
          : "Unable to send reset email",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md space-y-8 px-4 py-12">
      <HighRevLogo className="justify-center" />
      <Label htmlFor="title" className="text-2xl font-semibold text-zinc-900">
        Forgot password
      </Label>
      <p className="text-sm text-zinc-500">
        Enter your work email and we will send a reset link when an account
        matches.
      </p>
      {notice ? <Alert>{notice}</Alert> : null}
      {error ? <Alert variant="destructive">{error}</Alert> : null}
      <form className="space-y-4" onSubmit={onSubmit}>
        <section className="space-y-2">
          <Label htmlFor="email">Work email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </section>
        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? "Sending…" : "Send reset link"}
        </Button>
      </form>
      <p className="text-center text-sm text-zinc-500">
        <Link href="/login" className="text-teal-700 underline">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}