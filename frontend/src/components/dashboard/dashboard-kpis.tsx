import { KpiCard, KpiGrid } from "@/components/shared/kpi-card";
import { SourceNote } from "@/components/shared/source-note";
import type { AnnualTrendsResponse, OverviewResponse } from "@/lib/api";
import { formatCompact, formatNumber, formatYield, formatYieldValue, UNIT } from "@/lib/format";

type DashboardKpisProps = {
  overview: OverviewResponse;
  trends: AnnualTrendsResponse;
};

export function DashboardKpis({ overview, trends }: DashboardKpisProps) {
  const { coverage, field_crops: fieldCrops, coconut } = overview;
  const completeYears = trends.points.filter((point) => !point.is_partial_year);
  const firstYear = completeYears[0]?.year;
  const lastCompleteYear = trends.summary.complete_period_end_year;
  const annualProduction = completeYears.flatMap((point) => (point.production == null ? [] : [point.production]));
  const averageAnnualProduction = annualProduction.length
    ? annualProduction.reduce((sum, value) => sum + value, 0) / annualProduction.length
    : null;
  const period = `${coverage.year_start}–${coverage.year_end}`;

  return (
    <div className="flex flex-col gap-3">
      <KpiGrid>
        <KpiCard
          label={`Field-crop production, ${period}`}
          value={formatCompact(fieldCrops.total_production)}
          unit={UNIT.tonnes}
          footnote={`About ${formatCompact(averageAnnualProduction)} t a year over ${firstYear}–${lastCompleteYear}`}
        />
        <KpiCard
          label={`Cultivated area, ${period}`}
          value={formatCompact(fieldCrops.total_area)}
          unit={UNIT.hectares}
          footnote="Summed across crops and seasons, so land sown twice counts twice"
        />
        <KpiCard
          label="Aggregate yield, field crops"
          value={formatYieldValue(fieldCrops.aggregate_yield)}
          unit={UNIT.tonnesPerHectare}
          footnote="Total production ÷ total cultivated area"
        />
        <KpiCard
          label="Records analysed"
          value={formatNumber(coverage.total_records)}
          footnote={`${formatNumber(coverage.state_count)} states · ${formatNumber(coverage.district_count)} districts · ${formatNumber(coverage.crop_count)} crops · ${period}`}
        />
      </KpiGrid>
      <SourceNote>
        Field crops only; 1 Cr = 10 million, 1 L = 100,000. Coconut is counted in nuts and kept separate:{" "}
        {formatCompact(coconut.total_production)} {UNIT.nuts} from {formatCompact(coconut.total_area)} {UNIT.hectares} (
        {formatYield(coconut.aggregate_yield, UNIT.nutsPerHectare)}, {formatNumber(coconut.record_count)} records).
      </SourceNote>
    </div>
  );
}
