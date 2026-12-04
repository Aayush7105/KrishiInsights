import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { CardLink, ChartCard } from "@/components/shared/chart-card";
import { SourceNote, SOURCES } from "@/components/shared/source-note";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { StateListResponse } from "@/lib/api";
import { formatCompact, formatNumber, formatPercent, formatYieldValue, isNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

const TOP_COUNT = 10;

type StateLeaderboardCardProps = {
  leaderboard: StateListResponse;
  className?: string;
};

export function StateLeaderboardCard({ leaderboard, className }: StateLeaderboardCardProps) {
  const states = leaderboard.items.slice(0, TOP_COUNT);
  const national = leaderboard.total_production;
  const shares = states.map((state) =>
    isNumber(state.total_production) && isNumber(national) && national > 0
      ? (state.total_production / national) * 100
      : null,
  );
  const maxShare = Math.max(0, ...shares.filter((share): share is number => share !== null));

  return (
    <ChartCard
      className={cn("transition-shadow duration-200 hover:shadow-sm hover:ring-foreground/20", className)}
      title={`Top ${states.length} states by production`}
      description="Field crops, 1997–2015. Production is total volume; yield is production per hectare."
      action={<CardLink href="/regions">All states</CardLink>}
      footer={
        <>
          <span>1 Cr = 10 million, 1 L = 100,000. Hover a value to see it in full; click a state to view districts.</span>
          <SourceNote>{SOURCES.des}</SourceNote>
        </>
      }
    >
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="w-10 text-center">#</TableHead>
            <TableHead>State</TableHead>
            <TableHead className="text-right">Production (t)</TableHead>
            <TableHead className="text-right">Share</TableHead>
            <TableHead className="text-right">Area (ha)</TableHead>
            <TableHead className="text-right">Yield (t/ha)</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {states.map((state, index) => {
            const sharePct = shares[index];
            const barWidthPct = sharePct !== null && maxShare > 0 ? Math.max(4, (sharePct / maxShare) * 100) : 0;

            return (
              <TableRow key={state.state_id} className="group/row">
                <TableCell className="text-center tabular-nums">
                  <span
                    className={cn(
                      "inline-flex size-6 items-center justify-center rounded-full text-xs",
                      state.rank === 1 && "bg-(--chart-primary)/15 font-semibold text-(--chart-primary)",
                      (state.rank === 2 || state.rank === 3) && "bg-muted font-medium text-foreground",
                      state.rank > 3 && "text-muted-foreground",
                    )}
                  >
                    {state.rank}
                  </span>
                </TableCell>
                <TableCell className="whitespace-normal">
                  <div className="flex flex-col gap-0.5">
                    <Link
                      href={`/regions?state_id=${state.state_id}`}
                      className="inline-flex w-fit items-center gap-1 font-medium underline-offset-4 hover:underline"
                    >
                      <span>{state.state_name}</span>
                      <HugeiconsIcon
                        icon={ArrowRight01Icon}
                        strokeWidth={2}
                        className="size-3.5 text-muted-foreground opacity-0 transition-opacity group-hover/row:opacity-100"
                      />
                    </Link>
                    <span className="text-[11px] text-muted-foreground tabular-nums">
                      {formatNumber(state.districts_count)} districts · {formatNumber(state.crop_diversity_count)} crops
                    </span>
                  </div>
                </TableCell>
                <TableCell className="text-right font-medium tabular-nums" title={formatNumber(state.total_production)}>
                  {formatCompact(state.total_production)}
                </TableCell>
                <TableCell className="text-right text-muted-foreground tabular-nums">
                  {sharePct !== null ? (
                    <div className="inline-flex items-center justify-end gap-2">
                      <span>{formatPercent(sharePct)}</span>
                      <span
                        className="hidden h-1.5 w-14 overflow-hidden rounded-full bg-muted sm:inline-block"
                        aria-hidden
                      >
                        <span
                          className="block h-full rounded-full bg-(--chart-primary)"
                          style={{ width: `${barWidthPct}%` }}
                        />
                      </span>
                    </div>
                  ) : (
                    "—"
                  )}
                </TableCell>
                <TableCell className="text-right tabular-nums" title={formatNumber(state.total_area)}>
                  {formatCompact(state.total_area)}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  <span className="inline-flex rounded-md bg-muted/60 px-2 py-0.5 font-mono text-xs font-medium text-foreground">
                    {formatYieldValue(state.aggregate_yield)}
                  </span>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </ChartCard>
  );
}