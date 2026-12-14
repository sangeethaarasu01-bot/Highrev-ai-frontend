"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiClientError } from "@/lib/api-client";
import {
  acceptPendingWorkspaceInvitation,
  acceptWorkspaceInvitation,
  createWorkspace,
  fetchMyPendingInvitations,
  createWorkspaceInvitation,
  declineWorkspaceInvitation,
  deleteWorkspace,
  fetchWorkspace,
  fetchWorkspaceInvitations,
  fetchWorkspaceMembers,
  removeWorkspaceMember,
  resendWorkspaceInvitation,
  revokeWorkspaceInvitation,
  transferWorkspaceOwnership,
  type CreateInvitationInput,
  type CreateWorkspaceInput,
  type UpdateWorkspaceInput,
  updateWorkspace,
  updateWorkspaceMemberRole,
} from "@/lib/api/workspaces";
import type { PublicWorkspaceMember } from "@/lib/api/types";
import { useAppContextStore } from "@/stores/app-context-store";
import type { QueryClient } from "@tanstack/react-query";

const AUTH_ME_KEY = ["auth", "me"] as const;

type WorkspaceMembersQueryData = {
  members: PublicWorkspaceMember[];
};

async function refreshWorkspaceMembers(
  queryClient: QueryClient,
  workspaceId: string,
): Promise<void> {
  await queryClient.refetchQueries({
    queryKey: workspaceMembersQueryKey(workspaceId),
    type: "active",
  });
}

function patchMembersList(
  members: PublicWorkspaceMember[],
  invitationId: string,
): PublicWorkspaceMember[] {
  return members
    .map((member) => {
      if (member.invitationId !== invitationId) {
        return member;
      }
      if (member.membershipStatus === "pending") {
        return { ...member, membershipStatus: "revoked" as const };
      }
      return null;
    })
    .filter((member): member is PublicWorkspaceMember => member !== null);
}

export function workspaceQueryKey(workspaceId: string) {
  return ["workspaces", workspaceId] as const;
}

export function workspaceMembersQueryKey(workspaceId: string) {
  return ["workspaces", workspaceId, "members"] as const;
}

export function workspaceInvitationsQueryKey(workspaceId: string) {
  return ["workspaces", workspaceId, "invitations"] as const;
}

export function useWorkspaceDetails(workspaceId: string | null) {
  return useQuery({
    queryKey: workspaceId ? workspaceQueryKey(workspaceId) : ["workspaces", "none"],
    queryFn: () => fetchWorkspace(workspaceId!),
    enabled: Boolean(workspaceId),
  });
}

export function useWorkspaceMembers(workspaceId: string | null) {
  return useQuery({
    queryKey: workspaceId
      ? workspaceMembersQueryKey(workspaceId)
      : ["workspaces", "none", "members"],
    queryFn: () => fetchWorkspaceMembers(workspaceId!),
    enabled: Boolean(workspaceId),
  });
}

export function useCreateWorkspaceMutation() {
  const queryClient = useQueryClient();
  const setWorkspaceId = useAppContextStore((s) => s.setWorkspaceId);

  return useMutation({
    mutationFn: (input: CreateWorkspaceInput) => createWorkspace(input),
    onSuccess: async (data) => {
      setWorkspaceId(data.workspace.id);
      await queryClient.invalidateQueries({ queryKey: AUTH_ME_KEY });
    },
  });
}

export function useUpdateWorkspaceMutation(workspaceId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: UpdateWorkspaceInput) => {
      if (!workspaceId) {
        throw new ApiClientError("No workspace selected");
      }
      return updateWorkspace(workspaceId, input);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: AUTH_ME_KEY });
      if (workspaceId) {
        await queryClient.invalidateQueries({
          queryKey: workspaceQueryKey(workspaceId),
        });
      }
    },
  });
}

export function useWorkspaceInvitations(workspaceId: string | null) {
  return useQuery({
    queryKey: workspaceId
      ? workspaceInvitationsQueryKey(workspaceId)
      : ["workspaces", "none", "invitations"],
    queryFn: () => fetchWorkspaceInvitations(workspaceId!),
    enabled: Boolean(workspaceId),
  });
}

export function useCreateInvitationMutation(workspaceId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateInvitationInput) => {
      if (!workspaceId) {
        throw new ApiClientError("No workspace selected");
      }
      return createWorkspaceInvitation(workspaceId, input);
    },
    onSuccess: async () => {
      if (workspaceId) {
        await queryClient.invalidateQueries({
          queryKey: workspaceInvitationsQueryKey(workspaceId),
        });
        await queryClient.invalidateQueries({
          queryKey: ["workspaces", workspaceId, "members"],
        });
      }
    },
  });
}

export function useRevokeInvitationMutation(workspaceId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (invitationId: string) => {
      if (!workspaceId) {
        throw new ApiClientError("No workspace selected");
      }
      return revokeWorkspaceInvitation(workspaceId, invitationId);
    },
    onMutate: async (invitationId) => {
      if (!workspaceId) {
        return;
      }
      const queryKey = workspaceMembersQueryKey(workspaceId);
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<WorkspaceMembersQueryData>(queryKey);
      if (previous) {
        queryClient.setQueryData<WorkspaceMembersQueryData>(queryKey, {
          members: patchMembersList(previous.members, invitationId),
        });
      }
      return { previous, queryKey };
    },
    onError: (_error, _invitationId, context) => {
      if (context?.previous) {
        queryClient.setQueryData(context.queryKey, context.previous);
      }
    },
    onSettled: async () => {
      if (!workspaceId) {
        return;
      }
      await queryClient.invalidateQueries({
        queryKey: workspaceInvitationsQueryKey(workspaceId),
      });
      await refreshWorkspaceMembers(queryClient, workspaceId);
    },
  });
}

export function useUpdateMemberRoleMutation(workspaceId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: { memberUserId: string; role: "admin" | "member" }) => {
      if (!workspaceId) {
        throw new ApiClientError("No workspace selected");
      }
      return updateWorkspaceMemberRole(workspaceId, input.memberUserId, input.role);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: AUTH_ME_KEY });
      if (workspaceId) {
        await queryClient.invalidateQueries({
          queryKey: workspaceMembersQueryKey(workspaceId),
        });
      }
    },
  });
}

export function useMyPendingInvitations(enabled = true) {
  return useQuery({
    queryKey: ["workspaces", "invitations", "mine"],
    queryFn: () => fetchMyPendingInvitations(),
    enabled,
  });
}

export function useAcceptPendingInvitationMutation() {
  const queryClient = useQueryClient();
  const setWorkspaceId = useAppContextStore((s) => s.setWorkspaceId);

  return useMutation({
    mutationFn: (invitationId: string) =>
      acceptPendingWorkspaceInvitation(invitationId),
    onSuccess: async (data) => {
      setWorkspaceId(data.workspaceId);
      await queryClient.invalidateQueries({ queryKey: AUTH_ME_KEY });
      await queryClient.invalidateQueries({
        queryKey: ["workspaces", "invitations", "mine"],
      });
    },
  });
}

export function useAcceptInvitationMutation() {
  const queryClient = useQueryClient();
  const setWorkspaceId = useAppContextStore((s) => s.setWorkspaceId);

  return useMutation({
    mutationFn: (token: string) => acceptWorkspaceInvitation(token),
    onSuccess: async (data) => {
      setWorkspaceId(data.workspaceId);
      await queryClient.invalidateQueries({ queryKey: AUTH_ME_KEY });
    },
  });
}

export function useDeclineInvitationMutation() {
  return useMutation({
    mutationFn: (token: string) => declineWorkspaceInvitation(token),
  });
}

export function useRemoveMemberMutation(workspaceId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (memberUserId: string) => {
      if (!workspaceId) {
        throw new ApiClientError("No workspace selected");
      }
      return removeWorkspaceMember(workspaceId, memberUserId);
    },
    onMutate: async (memberUserId) => {
      if (!workspaceId) {
        return;
      }
      const queryKey = workspaceMembersQueryKey(workspaceId);
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<WorkspaceMembersQueryData>(queryKey);
      if (previous) {
        queryClient.setQueryData<WorkspaceMembersQueryData>(queryKey, {
          members: previous.members.map((member) =>
            member.userId === memberUserId
              ? { ...member, membershipStatus: "inactive" as const }
              : member,
          ),
        });
      }
      return { previous, queryKey };
    },
    onError: (_error, _memberUserId, context) => {
      if (context?.previous) {
        queryClient.setQueryData(context.queryKey, context.previous);
      }
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: AUTH_ME_KEY });
      if (workspaceId) {
        await refreshWorkspaceMembers(queryClient, workspaceId);
      }
    },
  });
}

export function useTransferOwnershipMutation(workspaceId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (newOwnerUserId: string) => {
      if (!workspaceId) {
        throw new ApiClientError("No workspace selected");
      }
      return transferWorkspaceOwnership(workspaceId, newOwnerUserId);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: AUTH_ME_KEY });
      if (workspaceId) {
        await queryClient.invalidateQueries({
          queryKey: workspaceMembersQueryKey(workspaceId),
        });
        await queryClient.invalidateQueries({
          queryKey: workspaceQueryKey(workspaceId),
        });
      }
    },
  });
}

export function useResendInvitationMutation(workspaceId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (invitationId: string) => {
      if (!workspaceId) {
        throw new ApiClientError("No workspace selected");
      }
      return resendWorkspaceInvitation(workspaceId, invitationId);
    },
    onSettled: async () => {
      if (workspaceId) {
        await queryClient.invalidateQueries({
          queryKey: workspaceInvitationsQueryKey(workspaceId),
        });
        await refreshWorkspaceMembers(queryClient, workspaceId);
      }
    },
  });
}

export function useDeleteWorkspaceMutation() {
  const queryClient = useQueryClient();
  const workspaceId = useAppContextStore((s) => s.workspaceId);
  const setWorkspaceId = useAppContextStore((s) => s.setWorkspaceId);
  const setSalesforceConnectionId = useAppContextStore((s) => s.setSalesforceConnectionId);

  return useMutation({
    mutationFn: async () => {
      if (!workspaceId) {
        throw new ApiClientError("No workspace selected");
      }
      await deleteWorkspace(workspaceId);
      return workspaceId;
    },
    onSuccess: async () => {
      setWorkspaceId(null);
      setSalesforceConnectionId(null);
      await queryClient.invalidateQueries({ queryKey: AUTH_ME_KEY });
    },
  });
}