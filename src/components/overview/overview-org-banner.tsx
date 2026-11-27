import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { Building2, Cloud, Globe2, Mail, UserRound } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "cn";
import { Skeleton } from "@/components/ui/skeleton";
import { connectionStatusLabel, formatDateTime } from "@/lib/format";
import type { PublicSalesforceConnection } from "@/lib/api/types";

type OverviewOrgBannerProps = {
  connection: PublicSalesforceConnection | null | undefined;
  isLoading: boolean;
};

export function OverviewOrgBanner({ connection, isLoading }: OverviewOrgBannerProps) {
  if (isLoading) {
    return <Skeleton className="h-36 w-full rounded-2xl" />;
  }

  if (!connection) {
    return (
      <section className="flex flex-col gap-4 rounded-2xl border border-dashed border-teal-200/80 bg-teal-50/50 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <h2 className="text-lg font-semibold text-zinc-900">No Salesforce org connected</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Connect production or sandbox to extract metadata and open the Organization Explorer.
          </p>
        </div>
        <Link
          href="/integrations/salesforce"
          className={cn(buttonVariants(), "bg-teal-600 text-white hover:bg-teal-700")}
        >
          Connect Salesforce
        </Link>
      </section>
    );
  }

  const statusVariant =
    connection.connectionStatus === "active"
      ? "success"
      : connection.connectionStatus === "error"
        ? "destructive"
        : "warning";

  return (
    <section className="rounded-2xl border border-border/80 bg-card p-5 shadow-sm sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Building2 className="size-5 text-teal-600" aria-hidden />
            <h2 className="text-lg font-semibold text-zinc-900">{connection.organizationName}</h2>
            <Badge variant={statusVariant}>{connectionStatusLabel(connection.connectionStatus)}</Badge>
            <Badge variant="muted" className="capitalize">
              {connection.environment}
            </Badge>
          </div>
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2 xl:grid-cols-4">
            <Fact icon={UserRound} label="Username" value={connection.username} />
            <Fact icon={Mail} label="Email" value={connection.email ?? "—"} />
            <Fact icon={Globe2} label="Instance" value={connection.instanceUrl} mono />
            <Fact icon={Cloud} label="Org ID" value={connection.salesforceOrgId} mono />
          </dl>
          <p className="mt-3 text-xs text-muted-foreground">
            Connected {formatDateTime(connection.lastConnectedAt)}
            {connection.lastValidatedAt
              ? ` · Validated ${formatDateTime(connection.lastValidatedAt)}`
              : null}
          </p>
          {connection.statusMessage ? (
            <p className="mt-2 text-xs text-amber-800 dark:text-amber-200">{connection.statusMessage}</p>
          ) : null}
        </div>
        <Link
          href="/organization-explorer/objects"
          className={cn(
            buttonVariants({ variant: "outline" }),
            "shrink-0 border-teal-200 text-teal-800 hover:bg-teal-50",
          )}
        >
          Open explorer
        </Link>
      </div>
    </section>
  );
}

function Fact({
  icon: Icon,
  label,
  value,
  mono,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex gap-2">
      <Icon className="mt-0.5 size-4 shrink-0 text-teal-600/80" aria-hidden />
      <div className="min-w-0">
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className={mono ? "truncate font-mono text-xs" : "truncate"} title={value}>
          {value}
        </dd>
      </div>
    </div>
  );
}