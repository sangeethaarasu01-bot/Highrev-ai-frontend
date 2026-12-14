import type { ReactNode } from "react";
import { OrganizationExplorerNav } from "@/components/explorer/organization-explorer-nav";

export default function OrganizationExplorerLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
          Organization Explorer
        </h1>
        <p className="text-sm text-muted-foreground">
          Browse extracted Salesforce metadata snapshots by category. Each view reflects one
          snapshot type and version from extraction history.
        </p>
      </header>
      <OrganizationExplorerNav />
      {children}
    </div>
  );
}