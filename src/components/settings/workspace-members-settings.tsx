"use client";

import { useEffect, useState } from "react";
import { Plus, X } from "lucide-react";
import { ApiClientError } from "@/lib/api-client";
import type { PublicWorkspaceMember } from "@/lib/api/types";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "cn";
import { PaginationControls } from "@/components/explorer/pagination-controls";

const MEMBERS_PAGE_SIZE = 10;

type WorkspaceMembersSettingsProps = {
  workspaceName: string;
  members: PublicWorkspaceMember[];
  membersLoading: boolean;
  membersError: unknown;
  canManageUsers: boolean;
  isOwner: boolean;
  invitePending: boolean;
  updateRolePending: boolean;
  removePending: boolean;
  revokePending: boolean;
  resendPending: boolean;
  onInvite: (input: {
    email: string;
    role: "member" | "admin";
  }) => Promise<boolean>;
  onRoleChange: (memberUserId: string, role: "member" | "admin") => void;
  onRemove: (memberUserId: string) => void;
  onMakeOwner: (memberUserId: string) => void;
  onRemoveInvitation: (invitationId: string) => void;
  onResendInvitation: (invitationId: string) => void;
};

const saveButtonClass =
  "h-10 rounded-lg bg-teal-200/90 px-5 text-sm font-medium text-teal-950 hover:bg-teal-300/90";

export function WorkspaceMembersSettings({
  workspaceName,
  members,
  membersLoading,
  membersError,
  canManageUsers,
  isOwner,
  invitePending,
  updateRolePending,
  removePending,
  revokePending,
  resendPending,
  onInvite,
  onRoleChange,
  onRemove,
  onMakeOwner,
  onRemoveInvitation,
  onResendInvitation,
}: WorkspaceMembersSettingsProps) {
  const [addOpen, setAddOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"member" | "admin">("member");
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const totalMembers = members.length;
  const totalPages = Math.max(1, Math.ceil(totalMembers / MEMBERS_PAGE_SIZE));

  useEffect(() => {
    setPage(1);
  }, [workspaceName]);

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [members.length, page, totalPages]);

  const pageStart = (page - 1) * MEMBERS_PAGE_SIZE;
  const pagedMembers = members.slice(pageStart, pageStart + MEMBERS_PAGE_SIZE);

  useEffect(() => {
    if (!addOpen) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setAddOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [addOpen]);

  function openAddUser() {
    setInviteEmail("");
    setInviteRole("member");
    setError(null);
    setAddOpen(true);
  }

  async function submitInvite() {
    const email = inviteEmail.trim();
    if (!email) {
      setError("Enter an email address.");
      return;
    }
    setError(null);
    const ok = await onInvite({ email, role: inviteRole });
    if (ok) {
      setAddOpen(false);
      setInviteEmail("");
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-100 pb-4">
        <div>
          <h2 className="text-base font-semibold text-zinc-900">
            Workspace Members
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            Manage users who have access to this workspace
          </p>
        </div>
        {canManageUsers ? (
          <Button
            type="button"
            variant="outline"
            className="h-9 gap-1.5 border-zinc-200 bg-white text-zinc-800"
            onClick={openAddUser}
          >
            <Plus className="size-4" aria-hidden />
            Add User
          </Button>
        ) : null}
      </div>

      {membersLoading ? (
        <p className="mt-6 text-sm text-zinc-500">Loading members…</p>
      ) : membersError ? (
        <Alert variant="destructive" className="mt-4">
          {membersError instanceof ApiClientError
            ? membersError.message
            : "Unable to load workspace members"}
        </Alert>
      ) : (
        <div className="mt-6 overflow-hidden rounded-xl border border-zinc-200">
          <table className="w-full min-w-[520px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-100 bg-zinc-50/80">
                <th className="px-4 py-3 font-medium text-zinc-600">User</th>
                <th className="w-32 px-4 py-3 font-medium text-zinc-600">
                  Role
                </th>
                <th className="w-28 px-4 py-3 font-medium text-zinc-600">
                  Status
                </th>
                <th className="w-44 px-4 py-3 font-medium text-zinc-600">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {pagedMembers.map((member) => (
                <MemberRow
                  key={member.invitationId ?? member.userId ?? member.email}
                  member={member}
                  canManageUsers={canManageUsers}
                  isOwner={isOwner}
                  updateRolePending={updateRolePending}
                  removePending={removePending}
                  revokePending={revokePending}
                  resendPending={resendPending}
                  onRoleChange={onRoleChange}
                  onMakeOwner={(memberUserId) => {
                    setError(null);
                    onMakeOwner(memberUserId);
                  }}
                  onRemove={(memberUserId) => {
                    setError(null);
                    const member = members.find(
                      (row) => row.userId === memberUserId,
                    );
                    const label = member?.fullName ?? "this member";
                    if (
                      !window.confirm(
                        `Remove ${label} from ${workspaceName}? They will lose access immediately.`,
                      )
                    ) {
                      return;
                    }
                    onRemove(memberUserId);
                  }}
                  onRemoveInvitation={(invitationId) => {
                    setError(null);
                    if (
                      !window.confirm(
                        "Remove this user from the workspace? Pending invitations will be revoked.",
                      )
                    ) {
                      return;
                    }
                    onRemoveInvitation(invitationId);
                  }}
                  onResendInvitation={(invitationId) => {
                    setError(null);
                    onResendInvitation(invitationId);
                  }}
                />
              ))}
            </tbody>
          </table>
          <div className="px-4 pb-3 pt-1">
            <PaginationControls
              page={page}
              totalPages={totalPages}
              total={totalMembers}
              onPageChange={setPage}
              disabled={membersLoading}
            />
          </div>
        </div>
      )}

      {error ? (
        <Alert variant="destructive" className="mt-4">
          {error}
        </Alert>
      ) : null}

      {addOpen ? (
        <AddUserModal
          workspaceName={workspaceName}
          email={inviteEmail}
          role={inviteRole}
          pending={invitePending}
          onEmailChange={setInviteEmail}
          onRoleChange={setInviteRole}
          onClose={() => setAddOpen(false)}
          onSubmit={submitInvite}
        />
      ) : null}
    </>
  );
}

function MemberRow({
  member,
  canManageUsers,
  isOwner,
  updateRolePending,
  removePending,
  revokePending,
  resendPending,
  onRoleChange,
  onMakeOwner,
  onRemove,
  onRemoveInvitation,
  onResendInvitation,
}: {
  member: PublicWorkspaceMember;
  canManageUsers: boolean;
  isOwner: boolean;
  updateRolePending: boolean;
  removePending: boolean;
  revokePending: boolean;
  resendPending: boolean;
  onRoleChange: (memberUserId: string, role: "member" | "admin") => void;
  onMakeOwner: (memberUserId: string) => void;
  onRemove: (memberUserId: string) => void;
  onRemoveInvitation: (invitationId: string) => void;
  onResendInvitation: (invitationId: string) => void;
}) {
  const isPending = member.membershipStatus === "pending";
  const isRemovedMember = member.membershipStatus === "inactive";
  const isInvitationClosed =
    member.membershipStatus === "declined" ||
    member.membershipStatus === "expired" ||
    member.membershipStatus === "revoked";
  const isWorkspaceOwner = member.role === "owner";
  const canEditRole =
    canManageUsers &&
    !isPending &&
    !isRemovedMember &&
    !isWorkspaceOwner &&
    (isOwner || member.role === "member");
  const showMemberActions =
    canManageUsers &&
    !isWorkspaceOwner &&
    !isPending &&
    !isRemovedMember &&
    member.userId;
  const showPendingActions =
    canManageUsers && isPending && member.invitationId && !isInvitationClosed;
  const showInvitationRemove =
    canManageUsers && member.invitationId && isInvitationClosed;

  return (
    <tr className="border-b border-zinc-100 last:border-0">
      <td className="px-4 py-4">
        <div className="flex items-center gap-3">
          <UserAvatar name={member.fullName} variant={member.role} />
          <div className="min-w-0">
            <p className="font-medium text-zinc-900">{member.fullName}</p>
            <p className="truncate text-xs text-zinc-500">{member.email}</p>
          </div>
        </div>
      </td>
      <td className="px-4 py-4 align-middle">
        {canEditRole ? (
          <select
            className="h-9 w-full min-w-[7.5rem] rounded-md border border-zinc-200 bg-white px-2 text-sm capitalize text-zinc-800"
            value={member.role === "admin" ? "admin" : "member"}
            disabled={updateRolePending}
            onChange={(event) => {
              const role = event.target.value === "admin" ? "admin" : "member";
              if (member.userId) {
                onRoleChange(member.userId, role);
              }
            }}
          >
            <option value="admin">Admin</option>
            <option value="member">Member</option>
          </select>
        ) : (
          <span className="inline-flex h-9 items-center text-sm capitalize text-zinc-700">
            {member.role}
          </span>
        )}
      </td>
      <td className="px-4 py-4 align-middle">
        <MemberStatusBadge status={member.membershipStatus} />
      </td>
      <td className="px-4 py-4 align-middle">
        {showMemberActions ? (
          <div className="flex flex-col gap-1 text-sm">
            <button
              type="button"
              className="text-left font-medium text-red-600 hover:text-red-700"
              disabled={removePending}
              onClick={() => onRemove(member.userId!)}
            >
              Remove
            </button>
            {isOwner ? (
              <button
                type="button"
                className="text-left font-medium text-emerald-600 hover:text-emerald-700"
                disabled={removePending}
                onClick={() => onMakeOwner(member.userId!)}
              >
                Make Owner
              </button>
            ) : null}
          </div>
        ) : showPendingActions ? (
          <div className="flex flex-col gap-1 text-sm">
            <button
              type="button"
              className="text-left font-medium text-teal-700 hover:text-teal-800"
              disabled={resendPending}
              onClick={() => onResendInvitation(member.invitationId!)}
            >
              Resend
            </button>
            <button
              type="button"
              className="text-left font-medium text-red-600 hover:text-red-700"
              disabled={revokePending}
              onClick={() => onRemoveInvitation(member.invitationId!)}
            >
              Remove
            </button>
          </div>
        ) : showInvitationRemove ? (
          <div className="flex flex-col gap-1 text-sm">
            <button
              type="button"
              className="text-left font-medium text-red-600 hover:text-red-700"
              disabled={revokePending}
              onClick={() => onRemoveInvitation(member.invitationId!)}
            >
              Remove
            </button>
          </div>
        ) : isRemovedMember ? (
          <span className="text-xs text-zinc-500">Removed</span>
        ) : (
          <span className="text-zinc-400">—</span>
        )}
      </td>
    </tr>
  );
}

function AddUserModal({
  workspaceName,
  email,
  role,
  pending,
  onEmailChange,
  onRoleChange,
  onClose,
  onSubmit,
}: {
  workspaceName: string;
  email: string;
  role: "member" | "admin";
  pending: boolean;
  onEmailChange: (value: string) => void;
  onRoleChange: (value: "member" | "admin") => void;
  onClose: () => void;
  onSubmit: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="presentation"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-zinc-200 bg-white p-6 shadow-lg"
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-user-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="add-user-title"
              className="text-lg font-semibold text-zinc-900"
            >
              Add User to {workspaceName}
            </h2>
            <p className="mt-1 text-sm text-zinc-500">
              We will email an invitation link. They appear as Pending until
              they accept.
            </p>
          </div>
          <button
            type="button"
            className="rounded-lg p-1 text-zinc-500 hover:bg-zinc-100"
            aria-label="Close"
            onClick={onClose}
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="mt-6 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="add-user-email">Users</Label>
            <Input
              id="add-user-email"
              type="email"
              placeholder="name@mail.com"
              value={email}
              onChange={(e) => onEmailChange(e.target.value)}
              className="h-11 border-zinc-200 bg-white"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="add-user-role">Role</Label>
            <select
              id="add-user-role"
              className="h-11 w-full rounded-md border border-zinc-200 bg-white px-3 text-sm"
              value={role}
              onChange={(e) =>
                onRoleChange(e.target.value === "admin" ? "admin" : "member")
              }
            >
              <option value="member">Member</option>
              <option value="admin">Admin</option>
            </select>
          </div>
        </div>

        <div className="mt-8 flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={pending}
          >
            Cancel
          </Button>
          <Button
            type="button"
            className={saveButtonClass}
            disabled={pending}
            onClick={onSubmit}
          >
            {pending ? "Adding…" : "Add User"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function MemberStatusBadge({
  status,
}: {
  status: PublicWorkspaceMember["membershipStatus"];
}) {
  if (status === "pending") {
    return (
      <span className="inline-flex rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-900">
        Pending
      </span>
    );
  }
  if (status === "active") {
    return (
      <span className="inline-flex rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-900">
        Active
      </span>
    );
  }
  if (status === "inactive") {
    return (
      <span className="inline-flex rounded-full bg-zinc-200 px-2.5 py-1 text-xs font-medium text-zinc-800">
        Removed
      </span>
    );
  }
  if (status === "declined") {
    return (
      <span className="inline-flex rounded-full bg-red-100 px-2.5 py-1 text-xs font-medium text-red-900">
        Declined
      </span>
    );
  }
  if (status === "expired") {
    return (
      <span className="inline-flex rounded-full bg-zinc-200 px-2.5 py-1 text-xs font-medium text-zinc-800">
        Expired
      </span>
    );
  }
  if (status === "revoked") {
    return (
      <span className="inline-flex rounded-full bg-zinc-200 px-2.5 py-1 text-xs font-medium text-zinc-800">
        Revoked
      </span>
    );
  }
  return (
    <span className="inline-flex rounded-full bg-zinc-100 px-2.5 py-1 text-xs font-medium text-zinc-700 capitalize">
      {status}
    </span>
  );
}

function UserAvatar({ name, variant }: { name: string; variant: string }) {
  const initial = name.trim().charAt(0).toUpperCase() || "?";
  return (
    <div
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold",
        variant === "owner" && "bg-teal-100 text-teal-800",
        variant === "admin" && "bg-violet-100 text-violet-800",
        variant === "member" && "bg-sky-100 text-sky-800",
        variant !== "owner" &&
          variant !== "admin" &&
          variant !== "member" &&
          "bg-zinc-100 text-zinc-700",
      )}
      aria-hidden
    >
      {initial}
    </div>
  );
}
