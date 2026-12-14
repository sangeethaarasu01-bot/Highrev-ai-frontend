"use client";

import Link from "next/link";
import {
  Building2,
  ChevronDown,
  Cloud,
  LogOut,
  Menu,
  PanelLeftOpen,
  Search,
  UserRound,
} from "lucide-react";
import { useMemo, useState } from "react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLogoutMutation } from "@/hooks/use-auth";
import { useWorkspaceContext } from "@/hooks/use-workspace-context";
import { useAppContextStore } from "@/stores/app-context-store";

type AppHeaderProps = {
  onOpenMobileNav: () => void;
};

export function AppHeader({ onOpenMobileNav }: AppHeaderProps) {
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const logoutMutation = useLogoutMutation();
  const {
    workspaces,
    workspaceId,
    setWorkspaceId,
    connections,
    salesforceConnectionId,
    setSalesforceConnectionId,
    activeWorkspace,
    activeConnection,
    profile,
  } = useWorkspaceContext();
  const sidebarCollapsed = useAppContextStore(
    (state) => state.sidebarCollapsed,
  );
  const toggleSidebar = useAppContextStore((state) => state.toggleSidebar);

  const userInitial = useMemo(() => {
    const name = profile?.user.fullName?.trim();
    return name ? name.charAt(0).toUpperCase() : "U";
  }, [profile?.user.fullName]);

  return (
    <header className="sticky top-0 z-20 border-b border-zinc-200 bg-white">
      <div className="flex h-14 items-center gap-3 px-3 lg:px-5">
        <Button
          variant="outline"
          size="icon-sm"
          className="lg:hidden"
          onClick={onOpenMobileNav}
          aria-label="Open navigation"
        >
          <Menu />
        </Button>

        {sidebarCollapsed ? (
          <Button
            variant="outline"
            size="icon-sm"
            className="hidden lg:inline-flex"
            onClick={toggleSidebar}
            aria-label="Show navigation sidebar"
            title="Show navigation"
          >
            <PanelLeftOpen />
          </Button>
        ) : null}

        <div className="flex min-w-0 items-center gap-2">
          <label className="sr-only" htmlFor="salesforce-org">
            Salesforce organization
          </label>
          <OrgSelect
            id="salesforce-org"
            value={salesforceConnectionId ?? ""}
            disabled={connections.length === 0}
            onChange={setSalesforceConnectionId}
            connections={connections}
            activeLabel={activeConnection?.organizationName ?? "No org"}
          />
        </div>

        <div className="mx-auto hidden w-full max-w-md lg:block">
          <AiSearchBar />
        </div>

        <div className="ml-auto flex items-center gap-2">
          <label className="sr-only" htmlFor="workspace-switcher">
            Workspace
          </label>
          <div className="flex min-w-0 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2 py-1.5">
            <Building2 className="size-4 text-zinc-500" aria-hidden />
            <select
              id="workspace-switcher"
              className="max-w-[9rem] truncate border-0 bg-transparent text-sm font-medium text-zinc-800 outline-none sm:max-w-[11rem]"
              value={workspaceId ?? ""}
              onChange={(event) => setWorkspaceId(event.target.value || null)}
            >
              {workspaces.length === 0 ? (
                <option value="">No workspace</option>
              ) : (
                workspaces.map((workspace) => (
                  <option
                    key={workspace.workspaceId}
                    value={workspace.workspaceId}
                  >
                    {workspace.workspaceName}
                  </option>
                ))
              )}
            </select>
          </div>

          <UserAccountMenu
            open={userMenuOpen}
            onToggle={() => setUserMenuOpen((value) => !value)}
            onClose={() => setUserMenuOpen(false)}
            initial={userInitial}
            profile={profile}
            activeWorkspace={activeWorkspace}
            onLogout={() => logoutMutation.mutate()}
            logoutPending={logoutMutation.isPending}
          />
        </div>
      </div>
    </header>
  );
}

function OrgSelect(props: {
  id: string;
  value: string;
  disabled: boolean;
  onChange: (id: string | null) => void;
  connections: Array<{ id: string; organizationName: string }>;
  activeLabel: string;
}) {
  if (props.connections.length === 0) {
    return (
      <Link
        href="/settings/connect"
        className="inline-flex h-9 items-center gap-2 rounded-lg border border-zinc-200 bg-white px-2.5 text-sm text-zinc-600 hover:bg-zinc-50"
      >
        <Cloud className="size-4 text-sky-600" />
        Connect org
        <ChevronDown className="size-3.5 text-zinc-400" />
      </Link>
    );
  }

  return (
    <div className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white pl-2 pr-1">
      <Cloud className="size-4 text-sky-600" aria-hidden />
      <select
        id={props.id}
        className="max-w-[7rem] truncate border-0 bg-transparent text-sm font-medium outline-none sm:max-w-[9rem]"
        value={props.value}
        disabled={props.disabled}
        onChange={(e) => props.onChange(e.target.value || null)}
      >
        {props.connections.map((c) => (
          <option key={c.id} value={c.id}>
            {c.organizationName}
          </option>
        ))}
      </select>
      {/* <ChevronDown className="size-3.5 text-zinc-400" aria-hidden /> */}
    </div>
  );
}

function AiSearchBar() {
  return (
    <div className="relative">
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-400" />
      <Input
        readOnly
        placeholder="AI Search"
        className="h-9 rounded-lg border-zinc-200 bg-zinc-50 pl-9 pr-14 text-sm"
        aria-label="AI Search"
      />
      <kbd className="pointer-events-none absolute right-2 top-1/2 hidden -translate-y-1/2 rounded border border-zinc-200 bg-white px-1.5 py-0.5 text-[10px] text-zinc-500 sm:inline">
        ⌘K
      </kbd>
    </div>
  );
}

function UserAccountMenu({
  open,
  onToggle,
  onClose,
  initial,
  profile,
  activeWorkspace,
  onLogout,
  logoutPending,
}: {
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  initial: string;
  profile: ReturnType<typeof useWorkspaceContext>["profile"];
  activeWorkspace: ReturnType<typeof useWorkspaceContext>["activeWorkspace"];
  onLogout: () => void;
  logoutPending: boolean;
}) {
  return (
    <div className="relative">
      <button
        type="button"
        onClick={onToggle}
        className="flex size-9 items-center justify-center rounded-full bg-teal-600 text-sm font-semibold text-white hover:bg-teal-700"
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Account menu"
      >
        {initial}
      </button>
      {open ? (
        <>
          <button
            type="button"
            className="fixed inset-0 z-10 cursor-default"
            aria-label="Close account menu"
            onClick={onClose}
          />
          <div
            className="absolute right-0 z-20 mt-2 w-56 rounded-xl border border-zinc-200 bg-white p-2 shadow-lg"
            role="menu"
          >
            <div className="border-b border-zinc-100 px-2 pb-2">
              <p className="text-sm font-medium text-zinc-900">
                {profile?.user.fullName}
              </p>
              <p className="truncate text-xs text-zinc-500">
                {profile?.user.email}
              </p>
              {activeWorkspace ? (
                <p className="mt-1 truncate text-xs text-zinc-500">
                  {activeWorkspace.workspaceName}
                </p>
              ) : null}
            </div>
            <Link
              href="/settings/account"
              onClick={onClose}
              className="mt-1 flex w-full items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-zinc-50"
            >
              <UserRound className="size-4" />
              Account settings
            </Link>
            <Link
              href="/settings"
              onClick={onClose}
              className="mt-1 flex w-full items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-zinc-50"
            >
              <Building2 className="size-4" />
              Workspace settings
            </Link>
            <button
              type="button"
              className={cn(
                "flex w-full items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-zinc-50",
              )}
              onClick={onLogout}
              disabled={logoutPending}
            >
              <LogOut className="size-4" />
              Sign out
            </button>
          </div>
        </>
      ) : null}
    </div>
  );
}
