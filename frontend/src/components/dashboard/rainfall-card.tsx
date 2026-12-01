import { cn } from "@/lib/utils";
import { CardLink, ChartCard } from "@/components/shared/chart-card";
import { SourceNote, SOURCES } from "@/components/shared/source-note";
import type { RainfallTrendsResponse } from "@/lib/api";
import { formatPercent, formatRainfall } from "@/lib/format";
import { RainfallSparkline } from "./rainfall-sparkline";
import { signedTextClass } from "./signed-text";

export function RainfallCard({ rainfall, className }: { rainfall: RainfallTrendsResponse; className?: string }) {
  const { summary } = rainfall;
  const data = rainfall.points.map((point) => ({
    year: point.year,
    deviation: point.lpa_deviation_pct ?? null,
    rainfall: point.annual_rainfall_mm ?? null,
  }));
  const stats = [
    { label: "Long-period average", value: formatRainfall(summary.lpa_mm), className: undefined },
    { label: "Monsoon share (Jun–Sep)", value: formatPercent(summary.mean_monsoon_share_pct), className: undefined },
    summary.driest_year && {
      label: `Driest year, ${summary.driest_year.year}`,
      value: formatPercent(summary.driest_year.deviation_pct, { signed: true }),
      className: signedTextClass(summary.driest_year.deviation_pct),
    },
    summary.wettest_year && {
      label: `Wettest year, ${summary.wettest_year.year}`,
      value: formatPercent(summary.wettest_year.deviation_pct, { signed: true }),
      className: signedTextClass(summary.wettest_year.deviation_pct),
    },
  ].filter((stat) => !!stat);

  return (
    <ChartCard
      className={className}
      title="National rainfall"
      description={`Annual rainfall vs the long-period average, ${summary.time_period.replace(" - ", "–")}, as % deviation.`}
      action={
<CardLink href="/rainfall">Rainfall analysis</CardLink>
      }
      footer={
        <>
          <span>Average of state values mapped from IMD subdivisions, not the official all-India rainfall index.</span>
          <SourceNote>{SOURCES.imd}</SourceNote>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <RainfallSparkline data={data} />
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
          {stats.map((stat) => (
            <div key={stat.label} className="flex flex-col gap-0.5">
              <dt className="text-xs text-muted-foreground">{stat.label}</dt>
              <dd className={cn("font-medium tabular-nums", stat.className)}>{stat.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </ChartCard>
  );
}
