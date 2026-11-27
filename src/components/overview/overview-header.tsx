import Link from "next/link";
import { ArrowRight, History, Plug } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "cn";

type OverviewHeaderProps = {
  orgName?: string | null;
  activeJobCount?: number;
};

export function OverviewHeader({ orgName, activeJobCount = 0 }: OverviewHeaderProps) {
  const title = orgName ?? "Organization overview";
  const subtitle = orgName
    ? "Monitor metadata health, snapshots, and extraction activity for this Salesforce org."
    : "Connect Salesforce to start extracting and exploring org metadata.";

  return (
    <div className="overflow-hidden rounded-2xl border border-teal-900/40 bg-gradient-to-br from-[#0a1c1b] via-[#0f2826] to-[#134e4a] shadow-lg shadow-teal-950/20">
      <div className="flex flex-col gap-6 p-6 sm:p-8 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-teal-100/80">
            HighRev · Overview
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            {title}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-teal-50/80">{subtitle}</p>
          {activeJobCount > 0 ? (
            <p className="mt-3 inline-flex items-center rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-teal-50">
              {activeJobCount} extraction job{activeJobCount === 1 ? "" : "s"} in progress
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2 lg:shrink-0">
          <Link
            href="/integrations/salesforce"
            className={cn(
              buttonVariants({ variant: "secondary", size: "default" }),
              "border-white/15 bg-white/10 text-white hover:bg-white/15",
            )}
          >
            <Plug />
            Organizations
          </Link>
          <Link
            href="/extraction-history"
            className={cn(buttonVariants({ size: "default" }), "bg-teal-500 text-white hover:bg-teal-400")}
          >
            <History />
            Extraction history
            <ArrowRight className="opacity-80" />
          </Link>
        </div>
      </div>
    </div>
  );
}