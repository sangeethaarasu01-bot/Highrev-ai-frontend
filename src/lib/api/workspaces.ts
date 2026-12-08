import { apiDelete, apiGet, apiPatch, apiPost } from "@/lib/api/api-response";
import type {
  PublicWorkspace,
  PublicWorkspaceInvitation,
  PublicWorkspaceMember,
} from "@/lib/api/types";

export type CreateWorkspaceInput = {
  name: string;
  description?: string;
};

export type UpdateWorkspaceInput = {
  name?: string;
  description?: string;
};

export function createWorkspace(
  input: CreateWorkspaceInput,
): Promise<{ workspace: PublicWorkspace }> {
  return apiPost<{ workspace: PublicWorkspace }>("/workspaces", input);
}

export function listWorkspaces(): Promise<{ workspaces: PublicWorkspace[] }> {
  return apiGet<{ workspaces: PublicWorkspace[] }>("/workspaces");
}

export function fetchWorkspace(
  workspaceId: string,
): Promise<{ workspace: PublicWorkspace }> {
  return apiGet<{ workspace: PublicWorkspace }>(`/workspaces/${workspaceId}`);
}

export function updateWorkspace(
  workspaceId: string,
  input: UpdateWorkspaceInput,
): Promise<{ workspace: PublicWorkspace }> {
  return apiPatch<{ workspace: PublicWorkspace }>(`/workspaces/${workspaceId}`, input);
}

export function deleteWorkspace(workspaceId: string): Promise<Record<string, never>> {
  return apiDelete<Record<string, never>>(`/workspaces/${workspaceId}`);
}

export function fetchWorkspaceMembers(
  workspaceId: string,
): Promise<{ members: PublicWorkspaceMember[] }> {
  return apiGet<{ members: PublicWorkspaceMember[] }>(
    `/workspaces/${workspaceId}/members`,
  );
}

export type CreateInvitationInput = {
  email: string;
  role?: "admin" | "member";
};

export function createWorkspaceInvitation(
  workspaceId: string,
  input: CreateInvitationInput,
): Promise<{
  invitation: PublicWorkspaceInvitation;
  emailSent: boolean;
  token?: string;
}> {
  return apiPost<{
    invitation: PublicWorkspaceInvitation;
    emailSent: boolean;
    token?: string;
  }>(
    `/workspaces/${workspaceId}/invitations`,
    input,
  );
}

export function fetchWorkspaceInvitations(
  workspaceId: string,
): Promise<{ invitations: PublicWorkspaceInvitation[] }> {
  return apiGet<{ invitations: PublicWorkspaceInvitation[] }>(
    `/workspaces/${workspaceId}/invitations`,
  );
}

export function revokeWorkspaceInvitation(
  workspaceId: string,
  invitationId: string,
): Promise<{ invitation: PublicWorkspaceInvitation }> {
  return apiDelete<{ invitation: PublicWorkspaceInvitation }>(
    `/workspaces/${workspaceId}/invitations/${invitationId}`,
  );
}

export function acceptWorkspaceInvitation(
  token: string,
): Promise<{ workspaceId: string; role: string }> {
  return apiPost<{ workspaceId: string; role: string }>("/workspaces/invitations/accept", {
    token,
  });
}

export function declineWorkspaceInvitation(token: string): Promise<Record<string, never>> {
  return apiPost<Record<string, never>>("/workspaces/invitations/decline", { token });
}

export function updateWorkspaceMemberRole(
  workspaceId: string,
  memberUserId: string,
  role: "admin" | "member",
): Promise<{ member: PublicWorkspaceMember }> {
  return apiPatch<{ member: PublicWorkspaceMember }>(
    `/workspaces/${workspaceId}/members/${memberUserId}`,
    { role },
  );
}