import type { RainfallRegionItem, RainfallRegionsResponse } from "@/lib/api/types";
import { formatPercent, formatRainfall } from "@/lib/format";
import { ChartCard } from "@/components/shared/chart-card";
import { EmptyState } from "@/components/shared/empty-state";
import { SOURCES, SourceNote } from "@/components/shared/source-note";
import { StateRainfallChart } from "./state-rainfall-chart";

function extreme(items: RainfallRegionItem[], key: "avg_annual_rainfall_mm" | "cv_pct", pick: "max" | "min") {
  const valid = items.filter((item) => item[key] != null);
  if (valid.length === 0) return undefined;
  return valid.reduce((best, item) => {
    const value = item[key] as number;
    const current = best[key] as number;
    return (pick === "max" ? value > current : value < current) ? item : best;
  });
}

export function StateRainfallCard({ data, selectedStateId }: { data: RainfallRegionsResponse; selectedStateId?: number }) {
  const { items } = data;
  const wettest = extreme(items, "avg_annual_rainfall_mm", "max");
  const driest = extreme(items, "avg_annual_rainfall_mm", "min");
  const mostVariable = extreme(items, "cv_pct", "max");
  const leastVariable = extreme(items, "cv_pct", "min");

  const highlights = [
    { label: "Wettest", item: wettest, value: formatRainfall(wettest?.avg_annual_rainfall_mm) },
    { label: "Driest", item: driest, value: formatRainfall(driest?.avg_annual_rainfall_mm) },
    { label: "Most variable", item: mostVariable, value: `CV ${formatPercent(mostVariable?.cv_pct)}` },
    { label: "Most stable", item: leastVariable, value: `CV ${formatPercent(leastVariable?.cv_pct)}` },
  ];

  return (
    <ChartCard
      title="Rainfall by state"
      description="Long-term averages over each state's full IMD record (1901–2015). Not affected by the filters above."
      footer={
        <>
          <SourceNote>{SOURCES.imd}</SourceNote>
          <SourceNote>
            Where several states share one IMD subdivision (for example the north-eastern states), they show identical values.
          </SourceNote>
        </>
      }
    >
      {items.length === 0 ? (
        <EmptyState title="No state rainfall records" description="The API returned no state rainfall averages." />
      ) : (
        <div className="flex flex-col gap-6">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 @3xl/main:grid-cols-4">
            {highlights.map(({ label, item, value }) => (
              <div key={label} className="flex flex-col gap-0.5">
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="text-sm font-medium">{item?.state_name ?? "—"}</dd>
                <dd className="text-xs text-muted-foreground tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          <StateRainfallChart items={items} selectedStateId={selectedStateId} />
        </div>
      )}
    </ChartCard>
  );
}
