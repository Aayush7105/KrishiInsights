import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon } from "@hugeicons/core-free-icons";
import type { DistrictListResponse, StateDetailResponse } from "@/lib/api/types";
import { formatCompact, formatNumber, formatYieldValue, toUnit, UNIT } from "@/lib/format";
import { DEFAULT_MEASURE, MEASURE_OPTIONS, MEASURE_UNIT, type Measure } from "@/lib/measures";
import { missingYears } from "@/lib/years";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ChartCard } from "@/components/shared/chart-card";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { KpiCard, KpiGrid } from "@/components/shared/kpi-card";
import { SOURCES, SourceNote } from "@/components/shared/source-note";
import { DistrictTable } from "./district-table";
import { MetricToggle } from "@/components/shared/metric-toggle";
import { SectionHeading } from "@/components/shared/section-heading";
import type { SortOrder } from "@/components/shared/sortable-head";
import type { DistrictSort } from "./options";
import { RainfallProfile } from "./rainfall-profile";
import { SeasonalChart } from "./seasonal-chart";
import { StateTrendChart } from "./state-trend-chart";
import { TopCropsChart } from "./top-crops-chart";

const TREND_TITLE: Record<Measure, string> = {
  production: "production",
  area: "cultivated area",
  yield: "aggregate yield",
};

type StateDetailProps = {
  detail: StateDetailResponse;
  districts: DistrictListResponse | { error: unknown };
  districtSort: DistrictSort;
  districtOrder: SortOrder;
  trendMetric: Measure;
  backHref: string;
  topCropLimit: number;
};

export function StateDetail({ detail, districts, districtSort, districtOrder, trendMetric, backHref, topCropLimit }: StateDetailProps) {
  const { coverage, field_crops: field, coconut, diversity } = detail;
  const trendPoints = detail.annual_trend.filter((point) => !point.is_partial_year);
  const partialPoints = detail.annual_trend.filter((point) => point.is_partial_year);
  const gapYears = missingYears(trendPoints.map((point) => point.year));
  const topCrops = detail.top_crops
    .filter((crop) => toUnit(crop.metric_unit) === UNIT.tonnes)
    .slice(0, topCropLimit);
  const period = coverage.first_year && coverage.last_year ? `${coverage.first_year}–${coverage.last_year}` : "No years";

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <div className="flex flex-col gap-3">
        <Button variant="ghost" size="sm" className="-ml-2 w-fit" asChild>
          <Link href={backHref}>
            <HugeiconsIcon icon={ArrowLeft01Icon} strokeWidth={2} />
            All states
          </Link>
        </Button>
        <SectionHeading
          title={detail.state_name}
          description={
            <span className="tabular-nums">
              {period} · {formatNumber(coverage.district_count)} districts · {formatNumber(coverage.crop_count)} crops ·{" "}
              {formatNumber(coverage.record_count)} records
            </span>
          }
        />
      </div>

      <KpiGrid>
        <KpiCard
          label="Field-crop production"
          value={formatCompact(field?.total_production)}
          unit={UNIT.tonnes}
          footnote={`Sum of all reported years, ${period}`}
        />
        <KpiCard label="Cultivated area" value={formatCompact(field?.total_area)} unit={UNIT.hectares} footnote="Field crops, all reported years" />
        <KpiCard
          label="Aggregate yield"
          value={formatYieldValue(field?.aggregate_yield)}
          unit={UNIT.tonnesPerHectare}
          footnote="All field crops combined, so it reflects crop mix"
        />
        <KpiCard
          label="Crop diversity (H′)"
          value={formatNumber(diversity?.shannon_diversity_index, { decimals: 2, fixed: true })}
          footnote={
            diversity
              ? `≈ ${formatNumber(diversity.effective_crops_count, { decimals: 1 })} effective crops · largest by area: ${diversity.primary_crop ?? "—"}`
              : "Not available"
          }
        />
      </KpiGrid>

      {coconut && (
        <KpiGrid>
          <KpiCard
            label="Coconut production"
            value={formatCompact(coconut.total_production)}
            unit={UNIT.nuts}
            footnote="Counted in nuts, kept separate from tonne totals"
          />
          <KpiCard
            label="Coconut yield"
            value={formatYieldValue(coconut.aggregate_yield, UNIT.nutsPerHectare)}
            unit={UNIT.nutsPerHectare}
            footnote={`${formatCompact(coconut.total_area)} ha · ${formatNumber(coconut.record_count)} records`}
          />
        </KpiGrid>
      )}

      <ChartCard
        title={`Annual ${TREND_TITLE[trendMetric]} (${MEASURE_UNIT[trendMetric]})`}
        description={trendMetric === "yield" ? "Field crops combined. Yield = production ÷ area per year." : "Field crops, excluding coconut."}
        action={<MetricToggle param="metric" options={MEASURE_OPTIONS} defaultValue={DEFAULT_MEASURE} label="Trend measure" />}
        footer={
          <>
            {partialPoints.length > 0 && (
              <span>
                {partialPoints.map((point) => point.year).join(", ")} left out: partial year with only{" "}
                {formatNumber(partialPoints.reduce((sum, point) => sum + point.record_count, 0))} records.
              </span>
            )}
            {gapYears.length > 0 && <span>Breaks in the line are years with no records: {gapYears.join(", ")}.</span>}
            <SourceNote>{SOURCES.des}</SourceNote>
          </>
        }
      >
        {trendPoints.length ? <StateTrendChart points={trendPoints} metric={trendMetric} /> : <EmptyState title="No annual data" />}
      </ChartCard>

      <div className="grid grid-cols-1 gap-4 md:gap-6 @5xl/main:grid-cols-2">
        <ChartCard
          title="Seasonal split"
          description="Each season's share of the state's field-crop production and area. A season with more area than production grows lighter crops."
          footer={<SourceNote>{SOURCES.des}</SourceNote>}
        >
          {detail.seasonal_breakdown.length ? <SeasonalChart seasons={detail.seasonal_breakdown} /> : <EmptyState title="No seasonal data" />}
        </ChartCard>
        <ChartCard
          title="Top crops by production (t)"
          description={`Field crops, ${period}. Production is total tonnes, not efficiency.`}
          footer={<SourceNote>{SOURCES.des}</SourceNote>}
        >
          {topCrops.length ? <TopCropsChart crops={topCrops} /> : <EmptyState title="No crop data" />}
        </ChartCard>
      </div>

      <ChartCard
        title={`Districts of ${detail.state_name}`}
        description={`${formatNumber(coverage.district_count)} districts, field crops, ${period}. Yield combines all crops a district grows.`}
        footer={<SourceNote>{SOURCES.des}</SourceNote>}
      >
        {"error" in districts ? (
          <ErrorState error={districts.error} />
        ) : districts.items.length ? (
          <DistrictTable districts={districts} sortBy={districtSort} sortOrder={districtOrder} />
        ) : (
          <EmptyState title="No districts on this page" description="Go back to the first page of results." />
        )}
      </ChartCard>

      <RainfallProfile stateId={detail.state_id} stateName={detail.state_name} rainfall={detail.rainfall} />
    </div>
  );
}

export function StateDetailError({ error, backHref }: { error: unknown; backHref: string }) {
  return (
    <Card>
      <ErrorState error={error}>
        <Button variant="outline" asChild>
          <Link href={backHref}>All states</Link>
        </Button>
      </ErrorState>
    </Card>
  );
}
