"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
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
import { useLoginMutation } from "@/hooks/use-auth";

const emailStepSchema = z.object({
  email: z.string().email("Enter a valid work email"),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1, "Password is required"),
});

type LoginForm = z.infer<typeof loginSchema>;

export function LoginClient() {
  const searchParams = useSearchParams();
  const loginMutation = useLoginMutation();
  const [step, setStep] = useState<"email" | "password">("email");
  const googleErrorFromUrl = searchParams.get("google_error");

  const form = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const errorMessage =
    loginMutation.error instanceof ApiClientError
      ? loginMutation.error.message
      : loginMutation.error
        ? "Login failed"
        : null;

  const onContinueEmail = () => {
    const email = form.getValues("email");
    const parsed = emailStepSchema.safeParse({ email });
    if (!parsed.success) {
      form.setError("email", {
        message: parsed.error.issues[0]?.message ?? "Invalid email",
      });
      return;
    }
    form.clearErrors("email");
    setStep("password");
  };

  const onGoogle = () => {
    try {
      const next = searchParams.get("next") ?? "/overview";
      startGoogleLogin(next);
    } catch {
      form.setError("root", {
        message:
          "Google sign-in is not configured. Check NEXT_PUBLIC_API_URL and the backend.",
      });
    }
  };

  const submitLogin = form.handleSubmit((values) => loginMutation.mutate(values));

  const onFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (step === "email") {
      onContinueEmail();
      return;
    }
    void submitLogin(event);
  };

  return (
    <div className="space-y-8">
      <HighRevLogo className="justify-center lg:justify-start" />

      <div className="space-y-2 text-center lg:text-left">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
          Get started with your account
        </h1>
      </div>

      {searchParams.get("registered") === "1" ? (
        <Alert>Registration successful. Sign in to continue.</Alert>
      ) : null}
      {googleErrorFromUrl ? (
        <Alert variant="destructive">{googleErrorFromUrl}</Alert>
      ) : null}
      {errorMessage ? (
        <Alert variant="destructive">{errorMessage}</Alert>
      ) : null}
      {form.formState.errors.root?.message ? (
        <Alert variant="destructive">{form.formState.errors.root.message}</Alert>
      ) : null}

      <div className="space-y-4">
        <GoogleSignInButton onClick={onGoogle} />

        <AuthDivider />

        <form className="space-y-4" onSubmit={onFormSubmit} noValidate method="post">
          <div className="space-y-2">
            <Label htmlFor="email" className="sr-only">
              Work email
            </Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="name@company.com"
              readOnly={step === "password"}
              className="h-11 border-zinc-200 bg-white shadow-sm"
              {...form.register("email")}
            />
            {form.formState.errors.email?.message ? (
              <p className="text-sm text-destructive">
                {form.formState.errors.email.message}
              </p>
            ) : null}
          </div>

          {step === "password" ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Password</Label>
                <button
                  type="button"
                  className="text-xs font-medium text-teal-700 hover:underline"
                  onClick={() => {
                    setStep("email");
                    form.setValue("password", "");
                  }}
                >
                  Change email
                </button>
              </div>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                className="h-11 border-zinc-200 bg-white shadow-sm"
                {...form.register("password")}
              />
              {form.formState.errors.password?.message ? (
                <p className="text-sm text-destructive">
                  {form.formState.errors.password.message}
                </p>
              ) : null}
              <p className="text-right text-sm">
                <Link href="/forgot-password" className="text-teal-700 underline">
                  Forgot password?
                </Link>
              </p>
            </div>
          ) : null}

          {step === "email" ? (
            <Button
              type="button"
              className="h-11 w-full bg-teal-600 text-base font-medium text-white hover:bg-teal-700"
              onClick={onContinueEmail}
            >
              Continue with Work Email
            </Button>
          ) : (
            <Button
              type="submit"
              className="h-11 w-full bg-teal-600 text-base font-medium text-white hover:bg-teal-700"
              disabled={loginMutation.isPending}
            >
              {loginMutation.isPending ? "Signing in…" : "Sign in"}
            </Button>
          )}
        </form>
      </div>

      <p className="text-center text-xs leading-relaxed text-zinc-500 lg:text-left">
        By signing up with TekziIQ, you acknowledge that you agree to our{" "}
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
        No account?{" "}
        <Link
          href="/register"
          className="font-medium text-teal-700 underline-offset-2 hover:underline"
        >
          Create one
        </Link>
      </p>
    </div>
  );
}