import { ChartCard } from "@/components/shared/chart-card";
import { SourceNote, SOURCES } from "@/components/shared/source-note";
import type { SeasonResponse } from "@/lib/api";
import { formatNumber, formatYield, isNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import { SeasonChart } from "./season-chart";

export function SeasonCard({ seasons }: { seasons: SeasonResponse }) {
  const data = seasons.items.map((item) => ({
    season: item.season,
    productionShare: item.production_share_pct ?? null,
    areaShare: item.area_share_pct ?? null,
    yield: item.aggregate_yield ?? null,
    crops: item.distinct_crops,
  }));

  const highestYield = data.reduce<number | null>(
    (max, item) => (isNumber(item.yield) && (max === null || item.yield > max) ? item.yield : max),
    null,
  );

  return (
    <ChartCard
      className="transition-shadow duration-200 hover:shadow-sm hover:ring-foreground/20"
      title="Seasons: share of production vs share of area"
      description="Each season's share of total field-crop production and cultivated area, 1997–2015 (%)."
      footer={
        <>
          <span>
            Whole Year includes long-duration crops such as sugarcane, which is why it produces far more per hectare than
            Kharif or Rabi.
          </span>
          <SourceNote>{SOURCES.des}</SourceNote>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <SeasonChart data={data} />
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Aggregate yield & crop diversity by season</span>
            <span>t/ha</span>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {data.map((item) => {
              const isPeakYield = highestYield !== null && item.yield === highestYield;
              return (
                <div
                  key={item.season}
                  className={cn(
                    "flex flex-col gap-0.5 rounded-lg border px-2.5 py-2",
                    isPeakYield ? "border-(--chart-1)/35 bg-(--chart-1)/8" : "border-border/60 bg-muted/30",
                  )}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-medium text-foreground">{item.season}</span>
                    <span className="text-[11px] text-muted-foreground tabular-nums">
                      {formatNumber(item.crops)} crops
                    </span>
                  </div>
                  <span className="text-sm font-semibold tabular-nums">{formatYield(item.yield)}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </ChartCard>
  );
}