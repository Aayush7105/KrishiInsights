import { ChartCard } from "@/components/shared/chart-card";
import { MetricToggle } from "@/components/shared/metric-toggle";
import { SourceNote, SOURCES } from "@/components/shared/source-note";
import type { AnnualTrendsResponse } from "@/lib/api";
import { formatNumber } from "@/lib/format";
import { DEFAULT_MEASURE, MEASURE_OPTIONS, type Measure } from "@/lib/measures";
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
    records: point.record_count,
  }));

  return (
    <ChartCard
      className="@container/card"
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
      <AnnualTrendChart data={points} metric={metric} />
    </ChartCard>
  );
}
