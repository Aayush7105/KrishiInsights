import { ChartCard } from "@/components/shared/chart-card";
import { MetricToggle } from "@/components/shared/metric-toggle";
import { SourceNote, SOURCES } from "@/components/shared/source-note";
import type { AnnualTrendsResponse } from "@/lib/api";
import { formatNumber, formatPercent, isNumber } from "@/lib/format";
import { DEFAULT_MEASURE, formatMeasure, MEASURE_OPTIONS, type Measure } from "@/lib/measures";
import { cn } from "@/lib/utils";
import { AnnualTrendChart } from "./annual-trend-chart";

const DESCRIPTIONS: Record<Measure, string> = {
  production: "Total field-crop production per harvest year, in tonnes.",
  area: "Total cultivated area per harvest year, in hectares (gross, summed across crops).",
  yield: "Aggregate yield per harvest year (production ÷ area), in tonnes per hectare.",
};

export function AnnualTrendCard({ trends, metric }: { trends: AnnualTrendsResponse; metric: Measure }) {
  const complete = trends.points.filter((point) => !point.is_partial_year);
  const partial = trends.points.filter((point) => point.is_partial_year);
  const counts = complete.map((point) => point.record_count);
  const points = complete.map((point) => ({
    year: point.year,
    production: point.production ?? null,
    area: point.area ?? null,
    yield: point.aggregate_yield ?? null,
    productionYoy: point.production_yoy_pct ?? null,
    areaYoy: point.area_yoy_pct ?? null,
    yieldYoy: point.yield_yoy_pct ?? null,
    records: point.record_count,
  }));

  const metricValues = points.flatMap((point) => {
    const value = point[metric];
    return isNumber(value) ? [{ year: point.year, value }] : [];
  });
  const average = metricValues.length
    ? metricValues.reduce((sum, entry) => sum + entry.value, 0) / metricValues.length
    : null;
  const peak = metricValues.reduce<{ year: number; value: number } | null>(
    (best, entry) => (!best || entry.value > best.value ? entry : best),
    null,
  );
  const changePct =
    metric === "production"
      ? trends.summary.production_change_pct
      : metric === "area"
        ? trends.summary.area_change_pct
        : trends.summary.yield_change_pct;
  const firstYear = trends.summary.base_year ?? complete[0]?.year;
  const lastYear = trends.summary.complete_period_end_year ?? complete.at(-1)?.year;

  return (
    <ChartCard
      className="@container/card transition-shadow duration-200 hover:shadow-sm hover:ring-foreground/20"
      title={`National trend, ${complete[0]?.year}–${complete.at(-1)?.year}`}
      description={DESCRIPTIONS[metric]}
      action={<MetricToggle param="metric" options={MEASURE_OPTIONS} defaultValue={DEFAULT_MEASURE} label="Metric" />}
      footer={
        <>
          {partial.length > 0 && (
            <span>
              {partial.map((point) => point.year).join(", ")} is left out: it is a partial reporting year (
              {partial.map((point) => formatNumber(point.record_count)).join(", ")} records).
            </span>
          )}
          {counts.length > 0 && (
            <span>
              Complete years hold {formatNumber(Math.min(...counts))}–{formatNumber(Math.max(...counts))} records each, so part
              of each year-to-year swing comes from how many districts reported.
            </span>
          )}
          <SourceNote>{SOURCES.des}</SourceNote>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <div className="flex items-center justify-between gap-2 rounded-lg border border-border/60 bg-muted/30 px-3 py-2">
            <span className="text-xs text-muted-foreground">
              Net change ({firstYear}–{lastYear})
            </span>
            <span
              className={cn(
                "text-sm font-semibold tabular-nums",
                isNumber(changePct) && changePct > 0 && "text-(--chart-positive)",
                isNumber(changePct) && changePct < 0 && "text-(--chart-negative)",
              )}
            >
              {formatPercent(changePct, { signed: true })}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 rounded-lg border border-border/60 bg-muted/30 px-3 py-2">
            <span className="text-xs text-muted-foreground">
              Peak year {peak ? `(${peak.year})` : ""}
            </span>
            <span className="text-sm font-semibold tabular-nums">
              {formatMeasure(metric, peak?.value ?? null, { compact: true })}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 rounded-lg border border-border/60 bg-muted/30 px-3 py-2">
            <span className="text-xs text-muted-foreground">Period average</span>
            <span className="text-sm font-semibold tabular-nums">
              {formatMeasure(metric, average, { compact: true })}
            </span>
          </div>
        </div>

        <AnnualTrendChart data={points} metric={metric} average={average} />
      </div>
    </ChartCard>
  );
}