"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { ApiClientError } from "@/lib/api-client";
import { fetchMe, login, logout, register, type LoginInput, type RegisterInput } from "@/lib/api/auth";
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
  if (next && next.startsWith("/") && !next.startsWith("//")) {
    return next;
  }
  return "/overview";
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

  return useMutation({
    mutationFn: (input: RegisterInput) => register(input),
    onSuccess: () => {
      router.replace("/login?registered=1");
    },
  });
}

export function useLogoutMutation() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const setWorkspaceId = useAppContextStore((s) => s.setWorkspaceId);
  const setSalesforceConnectionId = useAppContextStore((s) => s.setSalesforceConnectionId);

  return useMutation({
    mutationFn: () => logout(),
    onSuccess: async () => {
      setWorkspaceId(null);
      setSalesforceConnectionId(null);
      queryClient.clear();
      router.replace("/login");
    },
  });
}