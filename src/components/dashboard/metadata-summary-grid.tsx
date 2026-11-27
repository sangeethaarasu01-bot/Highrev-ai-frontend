import { AlertTriangle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatNumber } from "@/lib/format";
import type { SummaryCardState } from "@/lib/snapshot-summary";

type MetadataSummaryGridProps = {
  cards: Record<string, SummaryCardState>;
};

export function MetadataSummaryGrid({ cards }: MetadataSummaryGridProps) {
  const entries = Object.values(cards);

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {entries.map((card) => (
        <Card key={card.label}>
          <CardHeader className="border-0 pb-0">
            <CardTitle>{card.label}</CardTitle>
          </CardHeader>
          <CardContent>
            {card.state === "empty" ? (
              <p className="text-sm text-muted-foreground">Not extracted yet</p>
            ) : (
              <div className="space-y-2">
                <p className="text-2xl font-semibold tracking-tight">
                  {formatNumber(card.value)}
                </p>
                {card.warning ? (
                  <p className="flex items-start gap-1.5 text-xs text-amber-800 dark:text-amber-200">
                    <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                    <span>{card.warning}</span>
                  </p>
                ) : null}
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}