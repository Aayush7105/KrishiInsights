import Link from "next/link";
import { CardLink, ChartCard } from "@/components/shared/chart-card";
import { SourceNote, SOURCES } from "@/components/shared/source-note";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { StateListResponse } from "@/lib/api";
import { formatCompact, formatNumber, formatPercent, formatYieldValue } from "@/lib/format";

const TOP_COUNT = 10;

type StateLeaderboardCardProps = {
  leaderboard: StateListResponse;
  className?: string;
};

export function StateLeaderboardCard({ leaderboard, className }: StateLeaderboardCardProps) {
  const states = leaderboard.items.slice(0, TOP_COUNT);
  const national = leaderboard.total_production;

  return (
    <ChartCard
      className={className}
      title={`Top ${states.length} states by production`}
      description="Field crops, 1997–2015. Production is total volume; yield is production per hectare."
      action={
<CardLink href="/regions">All states</CardLink>
      }
      footer={
        <>
          <span>1 Cr = 10 million, 1 L = 100,000. Hover a value to see it in full.</span>
          <SourceNote>{SOURCES.des}</SourceNote>
        </>
      }
    >
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-8 text-right">#</TableHead>
            <TableHead>State</TableHead>
            <TableHead className="text-right">Production (t)</TableHead>
            <TableHead className="text-right">Share</TableHead>
            <TableHead className="text-right">Area (ha)</TableHead>
            <TableHead className="text-right">Yield (t/ha)</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {states.map((state) => (
            <TableRow key={state.state_id}>
              <TableCell className="text-right text-muted-foreground tabular-nums">{state.rank}</TableCell>
              <TableCell className="font-medium whitespace-normal">
                <Link href={`/regions?state_id=${state.state_id}`} className="underline-offset-4 hover:underline">
                  {state.state_name}
                </Link>
              </TableCell>
              <TableCell className="text-right tabular-nums" title={formatNumber(state.total_production)}>
                {formatCompact(state.total_production)}
              </TableCell>
              <TableCell className="text-right text-muted-foreground tabular-nums">
                {state.total_production != null && national ? formatPercent((state.total_production / national) * 100) : "—"}
              </TableCell>
              <TableCell className="text-right tabular-nums" title={formatNumber(state.total_area)}>
                {formatCompact(state.total_area)}
              </TableCell>
              <TableCell className="text-right tabular-nums">
                {formatYieldValue(state.aggregate_yield)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </ChartCard>
  );
}
