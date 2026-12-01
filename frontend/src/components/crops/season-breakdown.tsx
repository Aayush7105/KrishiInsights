import type { CropPerformanceResponse } from "@/lib/api";
import { formatArea, formatNumber, formatPercent, formatProduction, formatYield, isNumber } from "@/lib/format";
import { ChartCard } from "@/components/shared/chart-card";
import { SourceNote, SOURCES } from "@/components/shared/source-note";
import { Progress } from "@/components/ui/progress";

type SeasonBreakdownProps = {
  seasons: CropPerformanceResponse["seasonal_breakdown"];
  units: { production: string; area: string; yield: string };
  zeroProduction: boolean;
};

export function SeasonBreakdown({ seasons, units, zeroProduction }: SeasonBreakdownProps) {
  const total = seasons.reduce((sum, season) => sum + (season.total_production ?? 0), 0);
  const rows = [...seasons].sort((a, b) => (b.total_production ?? -1) - (a.total_production ?? -1));

  return (
    <ChartCard
      title="Season breakdown"
      description={zeroProduction ? "Cultivated area by cropping season." : "Share of total production by cropping season."}
      footer={
        <>
          <SourceNote>{SOURCES.des}</SourceNote>
          <SourceNote>DES season labels as reported; all years combined, including partial years.</SourceNote>
        </>
      }
    >
      <ul className="flex flex-col gap-4">
        {rows.map((season) => {
          const share = total > 0 && isNumber(season.total_production) ? (season.total_production / total) * 100 : null;
          return (
            <li key={season.season} className="flex flex-col gap-1.5">
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="font-medium">{season.season}</span>
                <span className="tabular-nums">
                  {formatProduction(season.total_production, { unit: units.production, compact: true })}
                  <span className="ml-2 text-muted-foreground">{formatPercent(share)}</span>
                </span>
              </div>
              <Progress
                value={share ?? 0}
                className="**:data-[slot=progress-indicator]:bg-(--chart-primary)"
                aria-label={`${season.season} share of production`}
              />
              <div className="flex justify-between gap-3 text-xs text-muted-foreground tabular-nums">
                <span>
                  {formatArea(season.total_area, { compact: true })} · {formatNumber(season.record_count)} {season.record_count === 1 ? "record" : "records"}
                </span>
                <span>
                  {zeroProduction ? "—" : formatYield(season.aggregate_yield, units.yield)}
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </ChartCard>
  );
}
