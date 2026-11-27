import { getPublicEnv } from "@/lib/env";

export function getGoogleLoginStartUrl(): string {
  const apiBase = getPublicEnv().NEXT_PUBLIC_API_URL.replace(/\/$/, "");
  return `${apiBase}/auth/google`;
}

/** Redirect browser to backend Google OAuth start (sets session cookie on callback). */
export function startGoogleLogin(returnTo?: string): void {
  const url = new URL(getGoogleLoginStartUrl());
  url.searchParams.set("returnTo", returnTo?.trim() || "/overview");
  window.location.assign(url.toString());
}