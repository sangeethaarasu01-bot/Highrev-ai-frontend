import type { LucideIcon } from "lucide-react";
import {
  AlertTriangle,
  Boxes,
  FileCode2,
  GitBranch,
  Hash,
  Layers,
  Shield,
  Sparkles,
  Workflow,
  Zap,
} from "lucide-react";
import { formatNumber } from "@/lib/format";
import type { SummaryCardKey, SummaryCardState } from "@/lib/snapshot-summary";

const METRIC_META: Record<
  SummaryCardKey,
  { icon: LucideIcon; accent: string; group: "schema" | "code" | "security" }
> = {
  objects: { icon: Boxes, accent: "text-teal-600", group: "schema" },
  fields: { icon: Hash, accent: "text-cyan-600", group: "schema" },
  relationships: { icon: GitBranch, accent: "text-sky-600", group: "schema" },
  validationRules: { icon: AlertTriangle, accent: "text-orange-600", group: "schema" },
  recordTypes: { icon: Layers, accent: "text-blue-600", group: "schema" },
  pageLayouts: { icon: Boxes, accent: "text-slate-600", group: "schema" },
  apexClasses: { icon: FileCode2, accent: "text-violet-600", group: "code" },
  apexTriggers: { icon: Zap, accent: "text-amber-600", group: "code" },
  flows: { icon: Workflow, accent: "text-indigo-600", group: "code" },
  lwcBundles: { icon: Sparkles, accent: "text-fuchsia-600", group: "code" },
  profiles: { icon: Shield, accent: "text-emerald-600", group: "security" },
  permissionSets: { icon: Shield, accent: "text-emerald-700", group: "security" },
  permissionSetGroups: { icon: Layers, accent: "text-lime-700", group: "security" },
};

const GROUP_LABELS = {
  schema: "Schema",
  code: "Code & automation",
  security: "Security",
} as const;

type OverviewMetricsGridProps = {
  cards: Record<SummaryCardKey, SummaryCardState>;
};

export function OverviewMetricsGrid({ cards }: OverviewMetricsGridProps) {
  const groups: (keyof typeof GROUP_LABELS)[] = ["schema", "code", "security"];

  return (
    <div className="space-y-6">
      {groups.map((group) => {
        const entries = (Object.entries(cards) as [SummaryCardKey, SummaryCardState][]).filter(
          ([key]) => METRIC_META[key].group === group,
        );
        return (
          <section key={group} className="space-y-3">
            <h3 className="text-sm font-semibold text-zinc-800">{GROUP_LABELS[group]}</h3>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {entries.map(([key, card]) => (
                <MetricTile key={key} cardKey={key} card={card} />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function MetricTile({ cardKey, card }: { cardKey: SummaryCardKey; card: SummaryCardState }) {
  const meta = METRIC_META[cardKey];
  const Icon = meta.icon;

  return (
    <article className="relative overflow-hidden rounded-xl border border-border/80 bg-card p-4 shadow-sm transition-shadow hover:shadow-md">
      <span
        className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-teal-500/80 via-teal-400/40 to-transparent"
        aria-hidden
      />
      <div className="flex items-start justify-between gap-2">
        <div className={`rounded-lg bg-muted/60 p-2 ${meta.accent}`}>
          <Icon className="size-4" aria-hidden />
        </div>
        <span className="text-xs font-medium text-muted-foreground">{card.label}</span>
      </div>
      <div className="mt-3">
        {card.state === "empty" ? (
          <p className="text-sm text-muted-foreground">Not extracted yet</p>
        ) : (
          <>
            <p className="text-2xl font-semibold tracking-tight tabular-nums">
              {formatNumber(card.value)}
            </p>
            {card.warning ? (
              <p className="mt-2 flex items-start gap-1.5 text-xs text-amber-800 dark:text-amber-200">
                <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                <span className="line-clamp-2">{card.warning}</span>
              </p>
            ) : null}
          </>
        )}
      </div>
    </article>
  );
}