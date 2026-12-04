import { cn } from "@/lib/utils";
import { CardLink, ChartCard } from "@/components/shared/chart-card";
import { SourceNote, SOURCES } from "@/components/shared/source-note";
import { Badge } from "@/components/ui/badge";
import type { RainfallTrendsResponse } from "@/lib/api";
import { formatNumber, formatPercent, formatRainfall } from "@/lib/format";
import { RainfallSparkline } from "./rainfall-sparkline";
import { signedTextClass } from "./signed-text";

export function RainfallCard({ rainfall, className }: { rainfall: RainfallTrendsResponse; className?: string }) {
  const { summary } = rainfall;
  const data = rainfall.points.map((point) => ({
    year: point.year,
    deviation: point.lpa_deviation_pct ?? null,
    rainfall: point.annual_rainfall_mm ?? null,
    category: point.rainfall_category ?? null,
  }));
  const stats = [
    {
      label: "Long-period average",
      value: formatRainfall(summary.lpa_mm),
      className: undefined,
      cardClassName: "border-border/60 bg-muted/30",
    },
    {
      label: "Monsoon share (Jun–Sep)",
      value: formatPercent(summary.mean_monsoon_share_pct),
      className: undefined,
      cardClassName: "border-border/60 bg-muted/30",
    },
    summary.driest_year && {
      label: `Driest year, ${summary.driest_year.year}`,
      value: formatPercent(summary.driest_year.deviation_pct, { signed: true }),
      className: signedTextClass(summary.driest_year.deviation_pct),
      cardClassName: "border-(--chart-negative)/25 bg-(--chart-negative)/6",
    },
    summary.wettest_year && {
      label: `Wettest year, ${summary.wettest_year.year}`,
      value: formatPercent(summary.wettest_year.deviation_pct, { signed: true }),
      className: signedTextClass(summary.wettest_year.deviation_pct),
      cardClassName: "border-(--chart-rain)/25 bg-(--chart-rain)/6",
    },
  ].filter((stat) => !!stat);

  return (
    <ChartCard
      className={cn("transition-shadow duration-200 hover:shadow-sm hover:ring-foreground/20", className)}
      title="National rainfall"
      description={`Annual rainfall vs the long-period average, ${summary.time_period.replace(" - ", "–")}, as % deviation.`}
      action={<CardLink href="/rainfall">Rainfall analysis</CardLink>}
      footer={
        <>
          <span>Average of state values mapped from IMD subdivisions, not the official all-India rainfall index.</span>
          <SourceNote>{SOURCES.imd}</SourceNote>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-[2px] bg-(--chart-rain)" aria-hidden />
              Above LPA
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-[2px] bg-(--chart-negative)" aria-hidden />
              Below LPA
            </span>
          </div>
          <Badge variant="outline" className="text-[11px] font-normal tabular-nums text-muted-foreground">
            {formatNumber(summary.excess_years_count)} excess · {formatNumber(summary.drought_years_count)} drought
          </Badge>
        </div>

        <RainfallSparkline data={data} />

        <dl className="grid grid-cols-2 gap-2.5">
          {stats.map((stat) => (
            <div key={stat.label} className={cn("flex flex-col gap-0.5 rounded-lg border px-3 py-2", stat.cardClassName)}>
              <dt className="text-[11px] text-muted-foreground">{stat.label}</dt>
              <dd className={cn("text-sm font-semibold tabular-nums", stat.className)}>{stat.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </ChartCard>
  );
}