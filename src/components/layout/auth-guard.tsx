"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ApiClientError } from "@/lib/api-client";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuthMe } from "@/hooks/use-auth";

type AuthGuardProps = {
  children: ReactNode;
};

export function AuthGuard({ children }: AuthGuardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { data, isLoading, isError, error } = useAuthMe();

  useEffect(() => {
    if (isLoading) {
      return;
    }
    if (isError && error instanceof ApiClientError && error.status === 401) {
      const query = searchParams.toString();
      const returnTo = query ? `${pathname}?${query}` : pathname;
      router.replace(`/login?next=${encodeURIComponent(returnTo)}`);
    }
  }, [error, isError, isLoading, pathname, router, searchParams]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white p-6">
        <div className="w-full max-w-md space-y-3">
          <Skeleton className="h-8 w-2/3 bg-zinc-200" />
          <Skeleton className="h-32 w-full bg-zinc-200" />
          <p className="text-sm text-zinc-500">Loading workspace…</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white p-6">
        <AuthErrorPanel error={error} />
      </div>
    );
  }

  return children;
}

function AuthErrorPanel({ error }: { error: unknown }) {
  const message =
    error instanceof ApiClientError
      ? error.isNetworkError
        ? "Cannot reach the API. Start the backend on port 5000 and set NEXT_PUBLIC_API_URL to http://localhost:5000/api."
        : error.message
      : "Unable to verify your session. Sign in again or check that the backend is running.";

  return (
    <div className="w-full max-w-md space-y-4 rounded-xl border border-border bg-card p-6 text-sm">
      <p className="font-medium">Sign-in required</p>
      <p className="text-muted-foreground">{message}</p>
      <a href="/login" className="inline-flex font-medium text-foreground underline">
        Go to sign in
      </a>
    </div>
  );
}