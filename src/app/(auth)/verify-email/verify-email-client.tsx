"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ApiClientError } from "@/lib/api-client";
import { verifyEmail } from "@/lib/api/auth";
import { Alert } from "@/components/ui/alert";
import { appendSearchParam } from "@/lib/append-search-param";
import { sanitizeInternalRedirectPath } from "@/lib/safe-redirect-path";

export function VerifyEmailClient() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get("token") ?? "";
  const nextPath = sanitizeInternalRedirectPath(searchParams.get("next"));
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!token) {
      setError("This verification link is missing a token.");
      return;
    }
    void verifyEmail(token)
      .then(() => {
        setSuccess(true);
        if (nextPath?.startsWith("/invite/")) {
          router.replace(appendSearchParam(nextPath, "verified", "1"));
          return;
        }
        if (nextPath) {
          router.replace(`/login?verified=1&next=${encodeURIComponent(nextPath)}`);
          return;
        }
        router.replace("/login?verified=1");
      })
      .catch((verifyError) => {
        setError(
          verifyError instanceof ApiClientError
            ? verifyError.message
            : "Verification failed",
        );
      });
  }, [nextPath, router, token]);

  if (success) {
    return (
      <p className="p-8 text-sm text-zinc-500">Email verified. Redirecting…</p>
    );
  }

  return (
    <div className="mx-auto max-w-md space-y-4 px-4 py-12">
      <h1 className="text-xl font-semibold text-zinc-900">Verify email</h1>
      {error ? <Alert variant="destructive">{error}</Alert> : <p className="text-sm text-zinc-500">Verifying…</p>}
      <Link href="/login" className="text-sm text-teal-700 underline">
        Back to sign in
      </Link>
    </div>
  );
}