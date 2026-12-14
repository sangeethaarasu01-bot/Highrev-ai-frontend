"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { ApiClientError } from "@/lib/api-client";
import { fetchMe, login, logout, register, type LoginInput, type RegisterInput } from "@/lib/api/auth";
import { sanitizeInternalRedirectPath } from "@/lib/safe-redirect-path";
import { useAppContextStore } from "@/stores/app-context-store";

const AUTH_ME_KEY = ["auth", "me"] as const;

export function useAuthMe(enabled = true) {
  return useQuery({
    queryKey: AUTH_ME_KEY,
    queryFn: fetchMe,
    enabled,
    retry: (count, error) => {
      if (error instanceof ApiClientError && error.status === 401) {
        return false;
      }
      return count < 1;
    },
  });
}

function resolvePostLoginPath(next: string | null): string {
  return sanitizeInternalRedirectPath(next) ?? "/overview";
}

export function useLoginMutation() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const searchParams = useSearchParams();
  const setWorkspaceId = useAppContextStore((s) => s.setWorkspaceId);

  return useMutation({
    mutationFn: (input: LoginInput) => login(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: AUTH_ME_KEY });
      const redirectPath = resolvePostLoginPath(searchParams.get("next"));
      const skipWorkspaceBootstrap = redirectPath.startsWith("/invite/");
      try {
        const profile = await fetchMe();
        if (!skipWorkspaceBootstrap) {
          const firstWorkspace = profile.workspaces[0];
          if (firstWorkspace) {
            setWorkspaceId(firstWorkspace.workspaceId);
          }
        }
      } catch {
        // Session cookie is set; AuthGuard will load /me after redirect.
      }
      router.replace(redirectPath);
    },
  });
}

export function useRegisterMutation() {
  const router = useRouter();
  const searchParams = useSearchParams();

  return useMutation({
    mutationFn: (input: RegisterInput) => {
      const next = sanitizeInternalRedirectPath(searchParams.get("next"));
      return register(next ? { ...input, next } : input);
    },
    onSuccess: () => {
      const next = sanitizeInternalRedirectPath(searchParams.get("next"));
      const query = new URLSearchParams({ registered: "1" });
      if (next) {
        query.set("next", next);
      }
      router.replace(`/login?${query.toString()}`);
    },
  });
}

type LogoutOptions = {
  /** Where to send the user after sign-out (default `/login`). */
  redirectTo?: string;
};

export function useLogoutMutation() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const setWorkspaceId = useAppContextStore((s) => s.setWorkspaceId);
  const setSalesforceConnectionId = useAppContextStore((s) => s.setSalesforceConnectionId);

  return useMutation({
    mutationFn: (_options?: LogoutOptions) => logout(),
    onSuccess: async (_data, options) => {
      setWorkspaceId(null);
      setSalesforceConnectionId(null);
      queryClient.clear();
      const target =
        options?.redirectTo && sanitizeInternalRedirectPath(options.redirectTo)
          ? options.redirectTo
          : "/login";
      router.replace(target);
    },
  });
}