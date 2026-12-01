import { ChartCard } from "@/components/shared/chart-card";
import { SourceNote, SOURCES } from "@/components/shared/source-note";
import type { SeasonResponse } from "@/lib/api";
import { formatYield } from "@/lib/format";
import { SeasonChart } from "./season-chart";

export function SeasonCard({ seasons }: { seasons: SeasonResponse }) {
  const data = seasons.items.map((item) => ({
    season: item.season,
    productionShare: item.production_share_pct ?? null,
    areaShare: item.area_share_pct ?? null,
    yield: item.aggregate_yield ?? null,
    crops: item.distinct_crops,
  }));

  return (
    <ChartCard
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
          <p className="text-xs text-muted-foreground">Aggregate yield by season (t/ha)</p>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm sm:grid-cols-3">
            {data.map((item) => (
              <div key={item.season} className="flex items-baseline justify-between gap-2">
                <dt className="text-muted-foreground">{item.season}</dt>
                <dd className="font-medium tabular-nums">{formatYield(item.yield)}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </ChartCard>
  );
}
