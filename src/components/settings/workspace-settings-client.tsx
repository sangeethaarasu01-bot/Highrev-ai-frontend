"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Plug, SlidersHorizontal, Users } from "lucide-react";
import { ApiClientError } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";
import { useWorkspaceContext } from "@/hooks/use-workspace-context";
import { WorkspaceConnectionsSettings } from "@/components/settings/workspace-connections-settings";
import {
  useCreateInvitationMutation,
  useDeleteWorkspaceMutation,
  useRemoveMemberMutation,
  useResendInvitationMutation,
  useRevokeInvitationMutation,
  useTransferOwnershipMutation,
  useUpdateMemberRoleMutation,
  useUpdateWorkspaceMutation,
  useWorkspaceDetails,
  useWorkspaceInvitations,
  useWorkspaceMembers,
} from "@/hooks/use-workspaces";
import { WorkspaceOnboardingGate } from "@/components/workspace/workspace-onboarding-gate";
import { WorkspaceSetupClient } from "@/components/workspace/workspace-setup-client";
import { useMyPendingInvitations } from "@/hooks/use-workspaces";
import { WorkspaceMembersSettings } from "@/components/settings/workspace-members-settings";
import { cn } from "cn";

type SettingsTab = "general" | "connections" | "users";

const TAB_ITEMS: Array<{
  id: SettingsTab;
  label: string;
  icon: typeof SlidersHorizontal;
}> = [
  { id: "general", label: "General", icon: SlidersHorizontal },
  { id: "connections", label: "Connections", icon: Plug },
  { id: "users", label: "Users", icon: Users },
];

const settingsCardClass =
  "rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm";
const saveButtonClass =
  "h-10 rounded-lg bg-teal-200/90 px-5 text-sm font-medium text-teal-950 hover:bg-teal-300/90";

function parseSettingsTab(value: string | null): SettingsTab | null {
  if (value === "general" || value === "connections" || value === "users") {
    return value;
  }
  return null;
}

export function WorkspaceSettingsClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [tab, setTab] = useState<SettingsTab>(
    () => parseSettingsTab(searchParams.get("tab")) ?? "general",
  );
  const {
    activeWorkspace,
    workspaceId,
    connections,
    connectionsLoading,
    workspaces,
    profile,
    refetchConnections,
  } = useWorkspaceContext();
  const workspaceDetailsQuery = useWorkspaceDetails(workspaceId);
  const workspaceRecord = workspaceDetailsQuery.data?.workspace;
  const isOwner = activeWorkspace?.role === "owner";
  const canManageUsers =
    activeWorkspace?.role === "owner" || activeWorkspace?.role === "admin";
  const canEdit = canManageUsers;
  const membersQuery = useWorkspaceMembers(workspaceId);
  const pendingInvitesQuery = useMyPendingInvitations(
    (profile?.workspaces.length ?? 0) === 0,
  );
  const hasPendingInvite = (pendingInvitesQuery.data?.invitations.length ?? 0) > 0;

  useEffect(() => {
    const fromUrl = parseSettingsTab(searchParams.get("tab"));
    if (fromUrl && fromUrl !== tab) {
      setTab(fromUrl);
    }
  }, [searchParams, tab]);

  const invitationsQuery = useWorkspaceInvitations(
    canManageUsers ? workspaceId : null,
  );
  const updateMutation = useUpdateWorkspaceMutation(workspaceId);
  const deleteMutation = useDeleteWorkspaceMutation();
  const inviteMutation = useCreateInvitationMutation(workspaceId);
  const updateRoleMutation = useUpdateMemberRoleMutation(workspaceId);
  const removeMemberMutation = useRemoveMemberMutation(workspaceId);
  const transferOwnershipMutation = useTransferOwnershipMutation(workspaceId);
  const revokeInvitationMutation = useRevokeInvitationMutation(workspaceId);
  const resendInvitationMutation = useResendInvitationMutation(workspaceId);

  const [workspaceName, setWorkspaceName] = useState("");
  const [savedWorkspaceName, setSavedWorkspaceName] = useState("");
  const [usersNotice, setUsersNotice] = useState<string | null>(null);
  const [usersError, setUsersError] = useState<string | null>(null);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    const name = workspaceRecord?.name ?? activeWorkspace?.workspaceName ?? "";
    setWorkspaceName(name);
    setSavedWorkspaceName(name);
  }, [activeWorkspace?.workspaceName, workspaceRecord?.name]);

  const hasWorkspace = workspaces.length > 0 && Boolean(workspaceId);
  const trimmedWorkspaceName = workspaceName.trim();
  const workspaceNameUnchanged =
    trimmedWorkspaceName === savedWorkspaceName.trim();
  const workspaceNameInvalid = trimmedWorkspaceName.length < 2;
  const generalUnchanged = workspaceNameUnchanged;
  const saveChangesDisabled =
    !canEdit ||
    updateMutation.isPending ||
    generalUnchanged ||
    workspaceNameInvalid;

  const pageWidthClass = tab === "connections" ? "max-w" : "max-w";

  const setSettingsTab = (next: SettingsTab) => {
    setTab(next);
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", next);
    if (next !== "connections") {
      params.delete("notice");
    }
    router.replace(`/settings?${params.toString()}`, { scroll: false });
  };

  return (
    <div className={cn("mx-auto w-full", pageWidthClass)}>
      <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
        Workspace settings
      </h1>

      <SettingsTabBar tab={tab} onTabChange={setSettingsTab} className="mt-6" />

      {tab === "general" ? (
        <section className={cn(settingsCardClass, "mt-6")}>
          <SettingsCardHeader
            title="General"
            description="Update your workspace information"
          />

          {!hasWorkspace ? (
            hasPendingInvite ? (
              <div className="mt-6">
                <WorkspaceOnboardingGate />
              </div>
            ) : (
            <WorkspaceSetupClient
              embedded
              showDescription={false}
              submitLabel="Save Changes"
              submitButtonClassName={saveButtonClass}
            />
            )
          ) : workspaceDetailsQuery.isLoading ? (
            <p className="mt-6 text-sm text-zinc-500">Loading workspace…</p>
          ) : workspaceDetailsQuery.isError ? (
            <Alert variant="destructive" className="mt-4">
              {workspaceDetailsQuery.error instanceof ApiClientError
                ? workspaceDetailsQuery.error.message
                : "Unable to load workspace details"}
            </Alert>
          ) : (
            <>
              <div className="mt-6 space-y-2">
                <Label htmlFor="workspace-name" className="text-zinc-700">
                  Name
                </Label>
                <Input
                  id="workspace-name"
                  value={workspaceName}
                  onChange={(e) => setWorkspaceName(e.target.value)}
                  disabled={!canEdit || updateMutation.isPending}
                  className="h-11 w-full border-zinc-200 bg-white"
                />
              </div>

              {saveNotice ? <Alert className="mt-4">{saveNotice}</Alert> : null}
              {saveError ? (
                <Alert variant="destructive" className="mt-4">
                  {saveError}
                </Alert>
              ) : null}

              <div className="mt-8 flex justify-end">
                <Button
                  type="button"
                  className={saveButtonClass}
                  disabled={saveChangesDisabled}
                  onClick={() => {
                    setSaveError(null);
                    setSaveNotice(null);
                    updateMutation.mutate(
                      { name: trimmedWorkspaceName },
                      {
                        onSuccess: () => {
                          setSavedWorkspaceName(trimmedWorkspaceName);
                          setSaveNotice("Workspace settings saved.");
                        },
                        onError: (error) => {
                          setSaveError(
                            error instanceof ApiClientError
                              ? error.message
                              : "Unable to save workspace settings",
                          );
                        },
                      },
                    );
                  }}
                >
                  {updateMutation.isPending ? "Saving…" : "Save Changes"}
                </Button>
              </div>

              {!canEdit ? (
                <p className="mt-4 text-xs text-zinc-400">
                  Only workspace owners and admins can change general settings.
                </p>
              ) : null}
            </>
          )}
        </section>
      ) : null}

      {tab === "connections" ? (
        <section className={cn(settingsCardClass, "mt-6")}>
          <WorkspaceConnectionsSettings
            workspaceId={workspaceId}
            hasWorkspace={hasWorkspace}
            connections={connections}
            connectionsLoading={connectionsLoading}
            members={membersQuery.data?.members ?? []}
            membersLoading={membersQuery.isLoading}
            refetchConnections={refetchConnections}
            onNeedWorkspace={() => setSettingsTab("general")}
          />
        </section>
      ) : null}

      {tab === "users" ? (
        <section className={cn(settingsCardClass, "mt-6")}>
          {!hasWorkspace ? (
            <SettingsCardHeader
              title="Workspace Members"
              description="Manage users who have access to this workspace"
            />
          ) : null}

          {!hasWorkspace ? (
            <p className="mt-4 text-sm text-zinc-500">
              Create a workspace on the{" "}
              <button
                type="button"
                className="font-medium text-teal-700 underline"
                onClick={() => setTab("general")}
              >
                General
              </button>{" "}
              tab to invite teammates.
            </p>
          ) : (
            <WorkspaceMembersSettings
              workspaceName={
                workspaceRecord?.name ??
                activeWorkspace?.workspaceName ??
                "Workspace"
              }
              members={membersQuery.data?.members ?? []}
              membersLoading={membersQuery.isLoading}
              membersError={membersQuery.error}
              canManageUsers={canManageUsers}
              isOwner={isOwner}
              invitePending={inviteMutation.isPending}
              updateRolePending={updateRoleMutation.isPending}
              removePending={removeMemberMutation.isPending}
              revokePending={revokeInvitationMutation.isPending}
              resendPending={resendInvitationMutation.isPending}
              onInvite={async (input) => {
                setUsersError(null);
                setUsersNotice(null);
                try {
                  const result = await inviteMutation.mutateAsync(input);
                  if (result.emailSent) {
                    setUsersNotice(
                      `Invitation email sent to ${input.email.trim()}. They will appear as Pending until they accept.`,
                    );
                  } else if (result.token) {
                    const link = `${window.location.origin}/invite/setup?token=${encodeURIComponent(result.token)}`;
                    setUsersNotice(
                      `Invitation created. Share this link: ${link}`,
                    );
                  } else {
                    setUsersNotice(
                      `Invitation created for ${input.email.trim()}.`,
                    );
                  }
                  void invitationsQuery.refetch();
                  void membersQuery.refetch();
                  return true;
                } catch (error) {
                  setUsersError(
                    error instanceof ApiClientError
                      ? error.message
                      : "Unable to create invitation",
                  );
                  return false;
                }
              }}
              onRoleChange={(memberUserId, role) => {
                setUsersError(null);
                updateRoleMutation.mutate(
                  { memberUserId, role },
                  {
                    onSuccess: () => setUsersNotice("Member role updated."),
                    onError: (error) => {
                      setUsersError(
                        error instanceof ApiClientError
                          ? error.message
                          : "Unable to update member role",
                      );
                    },
                  },
                );
              }}
              onRemove={(memberUserId) => {
                setUsersError(null);
                removeMemberMutation.mutate(memberUserId, {
                  onSuccess: () => setUsersNotice("Member removed from workspace."),
                  onError: (error) => {
                    setUsersError(
                      error instanceof ApiClientError
                        ? error.message
                        : "Unable to remove member",
                    );
                  },
                });
              }}
              onMakeOwner={(memberUserId) => {
                const member = membersQuery.data?.members.find(
                  (row) => row.userId === memberUserId,
                );
                if (
                  !window.confirm(
                    `Transfer ownership to ${member?.fullName ?? "this member"}? You will become an admin.`,
                  )
                ) {
                  return;
                }
                setUsersError(null);
                transferOwnershipMutation.mutate(memberUserId, {
                  onSuccess: () =>
                    setUsersNotice("Workspace ownership transferred."),
                  onError: (error) => {
                    setUsersError(
                      error instanceof ApiClientError
                        ? error.message
                        : "Unable to transfer ownership",
                    );
                  },
                });
              }}
                onRemoveInvitation={(invitationId) => {
                  revokeInvitationMutation.mutate(invitationId, {
                    onSuccess: () => setUsersNotice("User removed from workspace."),
                  onError: (error) => {
                    setUsersError(
                      error instanceof ApiClientError
                        ? error.message
                        : "Unable to remove invitation",
                    );
                  },
                });
              }}
              onResendInvitation={(invitationId) => {
                resendInvitationMutation.mutate(invitationId, {
                  onSuccess: (result) => {
                    if (result.token) {
                      const link = `${window.location.origin}/invite/setup?token=${encodeURIComponent(result.token)}`;
                      setUsersNotice(`Invitation resent. Share this link: ${link}`);
                    } else {
                      setUsersNotice("Invitation resent.");
                    }
                  },
                  onError: (error) => {
                    setUsersError(
                      error instanceof ApiClientError
                        ? error.message
                        : "Unable to resend invitation",
                    );
                  },
                });
              }}
            />
          )}

          {usersNotice ? <Alert className="mt-4">{usersNotice}</Alert> : null}
          {usersError ? (
            <Alert variant="destructive" className="mt-4">
              {usersError}
            </Alert>
          ) : null}

          {hasWorkspace && isOwner ? (
            <div className="mt-10 border-t border-zinc-100 pt-6">
              <h3 className="text-sm font-semibold text-red-700">
                Danger zone
              </h3>
              <p className="mt-1 text-xs text-zinc-500">
                Deleting suspends the workspace and removes member access.
              </p>
              <Button
                type="button"
                variant="outline"
                className="mt-4 border-red-200 text-red-700 hover:bg-red-50"
                disabled={deleteMutation.isPending}
                onClick={() => {
                  const confirmed = window.confirm(
                    "Delete this workspace? Members will lose access and Salesforce connections remain stored but inactive.",
                  );
                  if (!confirmed) {
                    return;
                  }
                  deleteMutation.mutate(undefined, {
                    onError: (error) => {
                      setUsersError(
                        error instanceof ApiClientError
                          ? error.message
                          : "Unable to delete workspace",
                      );
                    },
                  });
                }}
              >
                {deleteMutation.isPending ? "Deleting…" : "Delete workspace"}
              </Button>
            </div>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}

function SettingsCardHeader({
  title,
  description,
  bordered = true,
}: {
  title: string;
  description: string;
  bordered?: boolean;
}) {
  return (
    <div className={cn(bordered && "border-b border-zinc-100 pb-4")}>
      <h2 className="text-base font-semibold text-zinc-900">{title}</h2>
      <p className="mt-1 text-sm text-zinc-500">{description}</p>
    </div>
  );
}

function SettingsTabBar({
  tab,
  onTabChange,
  className,
}: {
  tab: SettingsTab;
  onTabChange: (tab: SettingsTab) => void;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "inline-flex rounded-xl border border-zinc-100 bg-zinc-100/80 p-1",
        className,
      )}
      role="tablist"
      aria-label="Workspace settings sections"
    >
      {TAB_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = tab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onTabChange(item.id)}
            className={cn(
              "inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors",
              active
                ? "bg-white text-zinc-900 shadow-sm"
                : "text-zinc-500 hover:text-zinc-800",
            )}
          >
            <Icon className="size-4" aria-hidden />
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
