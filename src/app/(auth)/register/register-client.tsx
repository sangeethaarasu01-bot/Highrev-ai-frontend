"use client";

import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ApiClientError } from "@/lib/api-client";
import { startGoogleLogin } from "@/lib/google-auth";
import { AuthDivider } from "@/components/auth/auth-divider";
import { HighRevLogo } from "@/components/auth/highrev-logo";
import { GoogleSignInButton } from "@/components/auth/google-sign-in-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";
import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { useRegisterMutation } from "@/hooks/use-auth";
import { sanitizeInternalRedirectPath } from "@/lib/safe-redirect-path";

const registerSchema = z.object({
  fullName: z.string().min(2, "Enter your full name"),
  email: z.string().email("Enter a valid work email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

type RegisterForm = z.infer<typeof registerSchema>;

const fieldClassName = "h-11 border-zinc-200 bg-white shadow-sm";

export function RegisterClient() {
  const registerMutation = useRegisterMutation();
  const searchParams = useSearchParams();
  const invitedEmail = searchParams.get("email")?.trim() ?? "";
  const returnPath = sanitizeInternalRedirectPath(searchParams.get("next"));

  const form = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: "", email: invitedEmail, password: "" },
  });

  useEffect(() => {
    if (invitedEmail) {
      form.setValue("email", invitedEmail);
    }
  }, [form, invitedEmail]);

  const errorMessage =
    registerMutation.error instanceof ApiClientError
      ? registerMutation.error.message
      : registerMutation.error
        ? "Registration failed"
        : null;

  const onGoogle = () => {
    startGoogleLogin(returnPath ?? "/overview");
  };

  return (
    <div className="space-y-6">
      <HighRevLogo className="justify-center lg:justify-start" />

      <div className="space-y-1 text-center lg:text-left">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
          Create your account
        </h1>
        <p className="text-sm text-zinc-500">
          Start analyzing Salesforce metadata with TekziIQ.
        </p>
      </div>

      {errorMessage ? (
        <Alert variant="destructive">{errorMessage}</Alert>
      ) : null}

      <div className="space-y-4">
        <GoogleSignInButton onClick={onGoogle} />

        <AuthDivider />

        <form
          className="space-y-4"
          noValidate
          method="post"
          onSubmit={(event) => {
            event.preventDefault();
            void form.handleSubmit((values) => registerMutation.mutate(values))(
              event,
            );
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="fullName">Full name</Label>
            <Input
              id="fullName"
              autoComplete="name"
              placeholder="Jane Smith"
              className={fieldClassName}
              {...form.register("fullName")}
            />
            {form.formState.errors.fullName?.message ? (
              <p className="text-sm text-destructive">
                {form.formState.errors.fullName.message}
              </p>
            ) : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Work email</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="name@company.com"
              className={fieldClassName}
              {...form.register("email")}
            />
            {form.formState.errors.email?.message ? (
              <p className="text-sm text-destructive">
                {form.formState.errors.email.message}
              </p>
            ) : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              autoComplete="new-password"
              placeholder="At least 8 characters"
              className={fieldClassName}
              {...form.register("password")}
            />
            {form.formState.errors.password?.message ? (
              <p className="text-sm text-destructive">
                {form.formState.errors.password.message}
              </p>
            ) : null}
          </div>
          <Button
            type="submit"
            className="h-11 w-full bg-teal-600 text-base font-medium text-white hover:bg-teal-700"
            disabled={registerMutation.isPending}
          >
            {registerMutation.isPending
              ? "Creating account…"
              : "Create account"}
          </Button>
        </form>
      </div>

      <p className="text-center text-xs leading-relaxed text-zinc-500 lg:text-left">
        By creating an account, you agree to our{" "}
        <Link
          href="/terms"
          className="text-teal-700 underline-offset-2 hover:underline"
        >
          Terms of Service
        </Link>{" "}
        and{" "}
        <Link
          href="/privacy"
          className="text-teal-700 underline-offset-2 hover:underline"
        >
          Privacy Policy
        </Link>
        .
      </p>

      <p className="text-center text-sm text-zinc-600 lg:text-left">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-medium text-teal-700 underline-offset-2 hover:underline"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
